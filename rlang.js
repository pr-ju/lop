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
# R.table("name"): a value as a finished table {columns, rows, stub (how many of the first columns label the rows), p (the columns with p-values), note}
.lop_tab <- function(d, stub = 0L, note = "") {
  d <- as.data.frame(d, optional = TRUE, stringsAsFactors = FALSE)
  nm <- names(d); if (is.null(nm)) nm <- character(ncol(d))
  cols <- lapply(unname(as.list(d)), function(v) if (is.list(v)) vapply(v, function(e) paste(format(e), collapse = ", "), "") else if (is.factor(v) || is.object(v)) as.character(v) else as.vector(v))
  p <- which(grepl("^(Pr\\(|p[ ._-]?val|p[ ._-]?adj|p$)", nm, ignore.case = TRUE)) - 1L
  list(columns = as.list(nm), rows = lapply(seq_len(nrow(d)), function(i) lapply(cols, function(v) v[i])), stub = stub, p = as.list(p), note = note)
}
# row names that carry something become the first column
.lop_named <- function(d, label = "", note = "", keep = .row_names_info(d) > 0) {
  if (!keep) return(.lop_tab(d, 0L, note))
  out <- cbind(data.frame(rownames(d), stringsAsFactors = FALSE), as.data.frame(d, optional = TRUE))
  names(out) <- c(label, names(d))
  .lop_tab(out, 1L, note)
}
.lop_num <- function(x) format(signif(unname(x), 4))
.lop_table <- function(x) {
  if (inherits(x, "table") && is.character(x)) stop("summary() of a data frame is text, not a table: make a data frame of the values you want, e.g. with sapply() or aggregate()")
  if (inherits(x, "summaryDefault")) return(.lop_tab(as.data.frame(as.list(unclass(x)), optional = TRUE)))   # summary() of numbers: one row
  if (inherits(x, "aovlist")) stop("an aov() with Error() terms is not one table: make a data frame of the part you want")
  if (inherits(x, "aov")) x <- summary(x)   # before lm: an aov is one too
  if (inherits(x, c("lm", "summary.lm", "summary.glm"))) {
    m <- if (inherits(x, c("summary.lm", "summary.glm"))) x else summary(x)
    co <- as.data.frame(stats::coef(m), optional = TRUE)
    note <- if (inherits(m, "summary.glm")) paste0(m$family$family, " model, AIC = ", .lop_num(m$aic), ", null deviance = ", .lop_num(m$null.deviance), ", residual deviance = ", .lop_num(m$deviance))
      else paste0("n = ", sum(m$df[1:2]), if (!is.null(m$r.squared)) paste0(", R\u00b2 = ", .lop_num(m$r.squared), ", adjusted R\u00b2 = ", .lop_num(m$adj.r.squared)), ", residual standard error = ", .lop_num(m$sigma))
    return(.lop_named(co, "Term", note, keep = TRUE))
  }
  if (inherits(x, "summary.aov")) { d <- as.data.frame(x[[1]], optional = TRUE); rownames(d) <- trimws(rownames(d)); return(.lop_named(d, "Term", keep = TRUE)) }
  if (inherits(x, "TukeyHSD")) {
    d <- do.call(rbind, lapply(names(x), function(f) data.frame(Factor = f, Comparison = rownames(x[[f]]), x[[f]], check.names = FALSE, row.names = NULL)))
    return(.lop_tab(d, 2L))
  }
  if (inherits(x, "htest")) {
    d <- list()
    if (length(x$statistic)) d[[names(x$statistic)[1]]] <- unname(x$statistic[1])
    for (k in seq_along(x$parameter)) d[[names(x$parameter)[k]]] <- unname(x$parameter[k])
    d[["p-value"]] <- x$p.value
    for (k in seq_along(x$estimate)) d[[names(x$estimate)[k]]] <- unname(x$estimate[k])
    if (length(x$conf.int) == 2) { level <- round(100 * attr(x$conf.int, "conf.level")); d[[paste0(level, "% CI low")]] <- x$conf.int[1]; d[[paste0(level, "% CI high")]] <- x$conf.int[2] }
    return(.lop_tab(as.data.frame(d, optional = TRUE), 0L, trimws(x$method)))
  }
  if (is.data.frame(x)) return(.lop_named(x))   # also anova()
  if (is.table(x) && length(dim(x)) == 2) {   # a cross table stays one
    d <- as.data.frame.matrix(x); dn <- names(dimnames(x))
    return(.lop_named(d, if (length(dn) == 2) dn[1] else "", if (length(dn) == 2 && nzchar(dn[2])) paste("Columns:", dn[2]) else "", keep = TRUE))
  }
  if (is.table(x)) {
    if (length(dim(x)) > 2) return(.lop_tab(as.data.frame(x), length(dim(x))))
    d <- data.frame(names(x), as.vector(x), stringsAsFactors = FALSE); names(d) <- c(if (length(names(dimnames(x)))) names(dimnames(x))[1] else "", "n")
    return(.lop_tab(d, 1L))
  }
  if (is.matrix(x)) {
    d <- as.data.frame(x, optional = TRUE, stringsAsFactors = FALSE); names(d) <- if (is.null(colnames(x))) seq_len(ncol(x)) else colnames(x)
    if (is.null(rownames(x))) return(.lop_tab(d))
    rownames(d) <- make.unique(rownames(x)); return(.lop_named(d, keep = TRUE))
  }
  if (is.atomic(x) && !is.null(x)) {
    v <- if (is.factor(x) || is.object(x)) as.character(x) else as.vector(x)
    if (is.null(names(x))) return(.lop_tab(data.frame(value = v, stringsAsFactors = FALSE)))
    return(.lop_tab(data.frame(name = names(x), value = v, stringsAsFactors = FALSE), 1L))
  }
  stop("this value (a ", class(x)[1], ") is not a table: make a data frame of it, e.g. with broom::tidy()")
}
# writes the value of a variable to stdout as csv, tsv, json or table
.lop_emit <- function(kind, name) {
  x <- get(name, envir = globalenv())
  if (kind == "table") cat(.lop_json(.lop_table(x)))
  else if (kind == "json") cat(.lop_json(x))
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
