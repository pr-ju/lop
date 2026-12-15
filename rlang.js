// R support (node server.js --rlang): one R process per notebook, started when its first R call runs and kept until the notebook is idle,
// restarted by the cell's Restart button, or the server stops. All R code of a notebook (R cells, R`…` in JavaScript cells, R.csv("name"), …)
// runs in this one session, one request after the other.
//
// The process runs DRIVER and reads its requests from stdin: "RUN <id> <mode>\n<plot folder>\n<code file>\n". The driver evaluates the file in the
// global environment (visible values are printed, like the R console), then writes an END mark to stdout and to stderr. The two streams are
// separate pipes, so a request is done when both marks have arrived. stdout is kept as bytes.
//   mode "exec": a graphics device writes every plot to the plot folder as plot-001.svg, plot-002.svg, …; the value of the last expression is kept
//                as .lop_last
//   mode "raw":  no device; what the code writes to stdout is the answer (the Notebook Kit's own R cells with `format`, and the serialisers below)
import {spawn, spawnSync} from "node:child_process";
import {promises as fs} from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

const DRIVER = String.raw`
args <- commandArgs(trailingOnly = TRUE); nonce <- args[1]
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
  else if (kind == "csv") utils::write.csv(.lop_df(x), stdout(), row.names = FALSE)
  else utils::write.table(.lop_df(x), stdout(), sep = "\t", quote = FALSE, row.names = FALSE)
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

const NAME = /^[A-Za-z.][A-Za-z0-9._]*$/;   // a variable that R.csv("name") etc. may read

export function createR({rscript = process.env.RSCRIPT || "Rscript", idleMinutes = 60} = {}) {
  const sessions = new Map();   // notebook name -> session
  let driverFile = null, driverReady = null;

  // Is R there? -> {version} or {error}
  function detect() {
    const r = spawnSync(rscript, ["--version"], {encoding: "utf8"});
    if (r.error || r.status !== 0) return {error: r.error?.code === "ENOENT" ? `${rscript} not found` : (r.stderr || r.error?.message || "Rscript failed").trim()};
    return {version: /\d+\.\d+(\.\d+)?/.exec((r.stdout + r.stderr))?.[0] ?? "?"};
  }
  const driverPath = () => driverReady ??= fs.mkdtemp(path.join(os.tmpdir(), "lop-r-")).then(async (d) => { driverFile = path.join(d, "driver.R"); await fs.writeFile(driverFile, DRIVER); return driverFile; });

  function start(key, cwd) {   // synchronous (the driver file exists by now), so two requests arriving together share one session
    const nonce = crypto.randomBytes(6).toString("hex");
    const child = spawn(rscript, [driverFile, nonce], {cwd, stdio: ["pipe", "pipe", "pipe"], env: {...process.env, LANG: process.env.LANG || "en_US.UTF-8"}});
    const s = {key, cwd, child, nonce, queue: Promise.resolve(), cur: null, dead: false, idle: null, last: {text: "", images: []}};
    const feed = (which) => (chunk) => { if (s.cur) { s.cur[which].push(chunk); s.cur.check(); } };   // output outside a request (start-up messages) is dropped
    child.stdout.on("data", feed("out")); child.stderr.on("data", feed("err"));
    child.on("error", (e) => finish(s, e.message));
    child.on("exit", (code) => finish(s, `R stopped (exit code ${code})`));
    child.stdin.on("error", () => {});
    return s;
  }
  function finish(s, message) {
    if (s.dead) return;
    s.dead = true; clearTimeout(s.idle); if (sessions.get(s.key) === s) sessions.delete(s.key);
    s.cur?.fail(message);
  }
  const touch = (s) => { clearTimeout(s.idle); s.idle = setTimeout(() => stop(s.key), idleMinutes * 60e3); s.idle.unref?.(); };

  // One request to the process: -> {out: Buffer, err, ok, images: [svg text]}
  async function exec(s, code, mode) {
    if (s.dead) throw new Error("The R session was restarted");
    touch(s);
    const id = String(Math.floor(Math.random() * 1e9)), work = await fs.mkdtemp(path.join(os.tmpdir(), "lop-r-run-")), file = path.join(work, "code.R");
    await fs.writeFile(file, code);
    const mark = Buffer.from(`\x01LOP-${s.nonce}-${id}-`), tail = Buffer.from("\x02");
    try {
      const r = await new Promise((resolve, reject) => {
        const job = s.cur = {out: [], err: [], fail: (m) => { s.cur = null; reject(new Error(m)); }};
        const scan = (chunks) => {   // the END mark in the bytes so far: {b, at, status} or null
          const b = Buffer.concat(chunks), at = b.indexOf(mark);
          if (at < 0) return null;
          const end = b.indexOf(tail, at + mark.length);
          return end < 0 ? null : {b, at, status: +b.subarray(at + mark.length, end).toString()};
        };
        job.check = () => {
          const o = scan(job.out), e = scan(job.err);
          if (!o || !e) return;
          s.cur = null;
          resolve({out: o.b.subarray(0, o.at), err: e.b.subarray(0, e.at).toString("utf8").replaceAll(file, "<cell>"), ok: o.status === 0});
        };
        s.child.stdin.write(`RUN ${id} ${mode}\n${work}\n${file}\n`);
      });
      r.images = [];
      if (mode === "exec") for (const f of (await fs.readdir(work)).filter((n) => /^plot-\d+\.svg$/.test(n)).sort()) {
        const svg = await fs.readFile(path.join(work, f), "utf8");
        if (/<(g|path|rect|use|image)\b/.test(svg)) r.images.push(svg);   // the device writes an empty page when nothing was drawn
      }
      return r;
    } finally { fs.rm(work, {recursive: true, force: true}).catch(() => {}); }
  }

  // One request of the page. o: {code, raw, want, name}
  //   code (may be empty): run in the session; raw: stdout is the answer (`out`), otherwise printed text and plots are
  //   want "csv" | "tsv" | "json": then the variable `name` (default: the value of the last expression) is serialised as `data`
  //   want "last": the printed text and plots of the latest run of the session
  // -> {ok, text, out (base64, raw only), data, err, images}
  async function run(key, cwd, o) {
    await driverPath();
    let s = sessions.get(key);
    if (!s || s.dead) { s = start(key, cwd); sessions.set(key, s); }
    const job = s.queue.then(() => doJob(s, o));
    s.queue = job.catch(() => {});
    return job;
  }
  async function doJob(s, o) {
    const res = {ok: true, text: "", err: "", images: []};
    if (o.code?.trim()) {
      const x = await exec(s, o.code, o.raw ? "raw" : "exec");
      res.ok = x.ok; res.err = x.err;
      if (o.raw) res.out = x.out.toString("base64");
      else { res.text = x.out.toString("utf8"); res.images = x.images; s.last = {text: res.text, images: res.images}; }
      if (!x.ok) return res;
    }
    if (o.want === "last") { res.text = s.last.text; res.images = s.last.images; }
    else if (["csv", "tsv", "json"].includes(o.want)) {
      const name = o.name || ".lop_last";
      if (!NAME.test(name)) { res.ok = false; res.err = `"${name}" is not a name of an R variable`; return res; }
      const x = await exec(s, `.lop_emit(${JSON.stringify(o.want)}, ${JSON.stringify(name)})`, "raw");
      res.ok = x.ok; res.data = x.out.toString("utf8"); res.err += x.err;
    }
    return res;
  }

  function stop(key) {
    const s = sessions.get(key);
    if (!s) return false;
    finish(s, "The R session was stopped"); s.child.kill("SIGKILL"); return true;
  }
  const stopAll = () => { for (const k of [...sessions.keys()]) stop(k); if (driverFile) fs.rm(path.dirname(driverFile), {recursive: true, force: true}).catch(() => {}); };

  return {detect, run, stop, stopAll, sessions};
}
