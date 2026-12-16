// R support (node server.js --rlang): the driver script of the R process; the process handling is in session.js
import {spawnSync} from "node:child_process";
import {createSession} from "./session.js";

const DRIVER = String.raw`
args <- commandArgs(trailingOnly = TRUE); nonce <- args[1]
local({ r <- getOption("repos"); if (is.null(r) || isTRUE(unname(r["CRAN"]) %in% c("@CRAN@", NA))) options(repos = c(CRAN = "https://cloud.r-project.org")) })   # install.packages() needs a mirror; Rscript has none
options(warn = 1, device = function(...) grDevices::pdf(NULL), width = 100)   # warnings at once; a plot without a device does not write Rplots.pdf

# a value as a table: data frames as they are, matrices and tables converted, a vector as one column
.lop_df <- function(x) {
  if (is.data.frame(x)) x
  else if (is.matrix(x) || is.table(x)) as.data.frame(x, stringsAsFactors = FALSE)
  else if (is.atomic(x) && !is.null(x)) data.frame(value = x)
  else stop("this value (a ", class(x)[1], ") is not a table: convert it first, e.g. with as.data.frame()")
}
# a value as JSON (base R only): a data frame as an array of rows, a list as an object (named) or array, a vector as an array, one value as itself
.lop_json <- function(x) {
  esc <- function(s) { s <- gsub("\\", "\\\\", s, fixed = TRUE); s <- gsub("\"", "\\\"", s, fixed = TRUE); s <- gsub("\n", "\\n", s, fixed = TRUE); s <- gsub("\r", "\\r", s, fixed = TRUE); s <- gsub("\t", "\\t", s, fixed = TRUE); paste0("\"", s, "\"") }
  atoms <- function(v) {
    if (is.factor(v) || inherits(v, c("Date", "POSIXt"))) v <- as.character(v)
    if (is.logical(v)) ifelse(is.na(v), "null", ifelse(v, "true", "false"))
    else if (is.numeric(v)) ifelse(is.na(v) | is.infinite(v), "null", format(v, digits = 15, trim = TRUE, scientific = FALSE))
    else ifelse(is.na(v), "null", esc(as.character(v)))
  }
  rec <- function(x) {
    if (is.null(x)) return("null")
    if (is.matrix(x) || is.table(x)) x <- as.data.frame(x, stringsAsFactors = FALSE)
    if (is.data.frame(x)) {
      if (!nrow(x) || !ncol(x)) return("[]")
      cols <- lapply(x, atoms)
      keys <- paste0(esc(names(x)), ":")
      rows <- vapply(seq_len(nrow(x)), function(i) paste0("{", paste0(keys, vapply(cols, function(cc) cc[i], ""), collapse = ","), "}"), "")
      return(paste0("[", paste(rows, collapse = ","), "]"))
    }
    if (is.list(x)) {
      parts <- vapply(x, rec, "")
      if (!is.null(names(x)) && all(nzchar(names(x)))) return(paste0("{", paste0(esc(names(x)), ":", parts, collapse = ","), "}"))
      return(paste0("[", paste(parts, collapse = ","), "]"))
    }
    a <- atoms(x)
    if (length(a) == 1) a else paste0("[", paste(a, collapse = ","), "]")
  }
  rec(x)
}
# writes the value of a variable to stdout as csv, tsv or json
.lop_emit <- function(kind, name) {
  x <- get(name, envir = globalenv())
  if (kind == "json") cat(.lop_json(x))
  else if (kind == "csv") utils::write.csv(.lop_df(x), stdout(), row.names = FALSE, na = "")
  else utils::write.table(.lop_df(x), stdout(), sep = "\t", quote = FALSE, row.names = FALSE, na = "")
}
.lop_run <- function(file, dir, mode) {
  if (mode == "exec") grDevices::svg(file.path(dir, "plot-%03d.svg"), width = 6, height = 4.2, onefile = FALSE)
  ok <- tryCatch({
    for (e in parse(file = file, encoding = "UTF-8", keep.source = FALSE)) {
      r <- withVisible(eval(e, globalenv()))
      if (mode == "exec") assign(".lop_last", r$value, envir = globalenv())
      if (r$visible) print(r$value)
    }
    TRUE
  }, error = function(e) { message("Error: ", conditionMessage(e)); FALSE },
     interrupt = function(e) { message("Interrupted"); FALSE })
  while (grDevices::dev.cur() > 1) try(grDevices::dev.off(), silent = TRUE)   # devices left open are closed (their files are complete)
  ok
}

con <- file("stdin", "r")
repeat {
  line <- readLines(con, n = 1)
  if (!length(line)) break
  if (!startsWith(line, "RUN ")) next
  p <- strsplit(line, " ", fixed = TRUE)[[1]]; id <- p[2]; mode <- p[3]
  dir <- readLines(con, n = 1); f <- readLines(con, n = 1)
  ok <- .lop_run(f, dir, mode)
  mark <- paste0("\001LOP-", nonce, "-", id, "-", if (ok) 0 else 1, "\002")
  cat(mark, file = stdout()); flush(stdout())
  cat(mark, file = stderr()); flush(stderr())
}
`;


// Is this an R we can use? -> {rscript, version} or {rscript, error}
export function probeR(rscript) {
  const r = spawnSync(rscript, ["--version"], {encoding: "utf8", timeout: 30000});
  if (r.error || r.status !== 0) return {rscript, error: r.error?.code === "ENOENT" ? "not found" : (r.stderr || r.error?.message || "Rscript failed").trim()};
  return {rscript, version: /\d+\.\d+(\.\d+)?/.exec(r.stdout + r.stderr)?.[0] ?? "?"};
}
export function createR({rscript = process.env.RSCRIPT || "Rscript", idleMinutes = 60} = {}) {
  const detect = () => { const p = probeR(rscript); return p.error ? {error: p.error === "not found" ? `${rscript} not found` : p.error} : {version: p.version}; };
  return {...createSession({
    label: "R", exe: rscript, ext: ".R", driver: DRIVER, args: (file, nonce) => [file, nonce], idleMinutes,
    name: /^[A-Za-z.][A-Za-z0-9._]*$/, last: ".lop_last", emit: (want, name) => `.lop_emit(${JSON.stringify(want)}, ${JSON.stringify(name)})`
  }), detect};
}
