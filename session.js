// Language sessions (R with --rlang, Python with --python): one process per notebook and language, started when its first call runs and kept until the
// notebook is idle, restarted by the cell's Restart button, or the server stops. All code of a notebook in that language (its cells, R`…` / Py`…` in
// JavaScript cells, R.csv("name"), …) runs in this one session, one request after the other.
//
// The process runs a driver script (see rlang.js, pylang.js) and reads its requests from stdin: "RUN <id> <mode>\n<plot folder>\n<code file>\n". The
// driver runs the file in the global namespace (the R console prints visible values, the Python driver the value of the last expression), then writes an
// END mark to stdout and to stderr. The two streams are separate pipes, so a request is done when both marks have arrived. stdout is kept as bytes.
//   mode "exec": every plot is written to the plot folder as plot-001.svg, plot-002.svg, …; the value of the last expression is kept (`last`)
//   mode "raw":  no plots; what the code writes to stdout is the answer (the Notebook Kit's own cells with `format`, and the serialisers of the driver)
import {spawn} from "node:child_process";
import {promises as fs} from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

// One language: {label "R", exe (the program), ext (".R"), driver (its script), args(driverFile, nonce), env (more environment), name (RegExp of a variable that
// R.csv("name") etc. may read), last (the variable that keeps the value of the last expression), emit(want, name) (code that writes it to stdout)}
export function createSession({label, exe, ext, driver, args, env = {}, name: NAME, last: LAST, emit, idleMinutes = 60}) {
  const sessions = new Map();   // notebook name -> session
  let driverFile = null, driverReady = null;

  const driverPath = () => driverReady ??= fs.mkdtemp(path.join(os.tmpdir(), `lop-${label.toLowerCase()}-`)).then(async (d) => { driverFile = path.join(d, "driver" + ext); await fs.writeFile(driverFile, driver); return driverFile; });

  function start(key, cwd) {   // synchronous (the driver file exists by now), so two requests arriving together share one session
    const nonce = crypto.randomBytes(6).toString("hex");
    const child = spawn(exe, args(driverFile, nonce), {cwd, stdio: ["pipe", "pipe", "pipe"], env: {...process.env, LANG: process.env.LANG || "en_US.UTF-8", ...env}});
    const s = {key, cwd, child, nonce, queue: Promise.resolve(), cur: null, dead: false, idle: null, last: {text: "", images: []}};
    const feed = (which) => (chunk) => { if (s.cur) { s.cur[which].push(chunk); s.cur.check(); } };   // output outside a request (start-up messages) is dropped
    child.stdout.on("data", feed("out")); child.stderr.on("data", feed("err"));
    child.on("error", (e) => finish(s, e.message));
    child.on("exit", (code) => finish(s, `${label} stopped (exit code ${code})`));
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
    if (s.dead) throw new Error(`The ${label} session was restarted`);
    touch(s);
    const id = String(Math.floor(Math.random() * 1e9)), work = await fs.mkdtemp(path.join(os.tmpdir(), `lop-${label.toLowerCase()}-run-`)), file = path.join(work, "code" + ext);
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
  //   want "csv" | "tsv" | "json" | "table": then the variable `name` (default: the value of the last expression) is serialised as `data`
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
    else if (["csv", "tsv", "json", "table"].includes(o.want)) {
      const name = o.name || LAST;
      if (!NAME.test(name)) { res.ok = false; res.err = `"${name}" is not a name of ${label === "R" ? "an" : "a"} ${label} variable`; return res; }
      const x = await exec(s, emit(o.want, name), "raw");
      res.ok = x.ok; res.data = x.out.toString("utf8"); res.err += x.err;
    }
    return res;
  }

  function stop(key) {
    const s = sessions.get(key);
    if (!s) return false;
    finish(s, `The ${label} session was stopped`); s.child.kill("SIGKILL"); return true;
  }
  const stopAll = () => { for (const k of [...sessions.keys()]) stop(k); if (driverFile) fs.rm(path.dirname(driverFile), {recursive: true, force: true}).catch(() => {}); };

  return {run, stop, stopAll, sessions};
}
