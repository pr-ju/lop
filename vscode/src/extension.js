// VS Code extension: opens *.onb.html files in the notebook editor (a webview showing index.html).
// The page talks to this file with messages where it would otherwise use HTTP; the answers come from the same core.js that server.js uses.
import * as vscode from "vscode";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import {createCore, pruneTrash} from "../../core.js";
import {serialize} from "../../format.js";
import {createLangs} from "./langs.js";

const VIEW_TYPE = "lop.notebook";
const TEST = process.env.OBS_LOCAL_TEST === "1";   // lets the extension tests drive the page
const norm = (t) => t.replace(/\r\n/g, "\n");      // a file with Windows line ends reads back with \r\n; the page always has \n
const editors = new Map();                          // document uri -> {name, core, flush, applyText, send, ...}
let output, langs;
const hooks = {};                                   // tests replace dialogs here
const openExternal = (uri) => (TEST && hooks.openExternal ? hooks.openExternal(uri) : vscode.env.openExternal(uri));

// ---- Export: the notebook is saved into the document first, so the page shows the current state
async function freshPage(ed, print) {
  const pend = await ed.flush(); if (pend) await ed.core.api("PUT", "/api/notebooks/" + encodeURIComponent(ed.name), pend);
  return ed.core.exportPage(ed.name, true, print);
}
async function exportHtml(ed) {
  const uri = await saveDialog({defaultUri: vscode.Uri.file(path.join(ed.dir, ed.name.replace(/\.onb$/, "") + ".html")), filters: {"HTML page": ["html"]}, saveLabel: "Export"});
  if (!uri) return;
  await vscode.workspace.fs.writeFile(uri, Buffer.from(await freshPage(ed), "utf8"));
  vscode.window.showInformationMessage(`Exported ${path.basename(uri.fsPath)} — a stand-alone page with the data files embedded.`);
}
// a copy of the notebook file, to hand on
async function exportNotebook(ed) {
  const uri = await saveDialog({defaultUri: vscode.Uri.file(path.join(ed.dir, ed.name.replace(/\.onb$/, "") + "_copy.onb.html")), filters: {"Observable notebook": ["onb.html"]}, saveLabel: "Export"});
  if (!uri) return;
  const pend = await ed.flush(); if (pend) await ed.core.api("PUT", "/api/notebooks/" + encodeURIComponent(ed.name), pend);
  await vscode.workspace.fs.writeFile(uri, Buffer.from(ed.document.getText(), "utf8"));
  vscode.window.showInformationMessage(`Exported ${path.basename(uri.fsPath)}`);
}
// Print / Save as PDF: a webview cannot print, so the print preview is written to a temporary folder and opened in the default browser
let printDir = null;
async function printPdf(ed, {code, w}) {
  const page = await freshPage(ed, {code: (code ?? []).filter(Number.isInteger), w: Math.min(3000, Math.max(300, +w || 1000))});
  if (!printDir || !fs.existsSync(printDir)) printDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "lop-print-"));
  const file = path.join(printDir, ed.name.replace(/\.onb$/, "") + ".print.html");
  await fs.promises.writeFile(file, page);
  if (!(await openExternal(vscode.Uri.file(file)))) throw new Error(`The browser did not open. The page is in ${file}`);
  vscode.window.setStatusBarMessage("The print preview opens in your browser", 5000);
}
const saveDialog = (o) => (TEST && hooks.saveDialog ? hooks.saveDialog(o) : vscode.window.showSaveDialog(o));

const lastPrune = new Map();   // deleted cells are removed for real after 30 days; checked at most once every 6 hours per folder
const pruneOld = async (root) => { if (Date.now() - (lastPrune.get(root) ?? 0) < 6 * 36e5) return; lastPrune.set(root, Date.now()); const n = await pruneTrash(root, 30).catch(() => 0); if (n) logLine(`removed ${n} deleted cell(s) older than 30 days from ${root}`); };
const logLine = (text) => output?.appendLine(`[${new Date().toISOString().slice(11, 19)}] ${text}`);

class NotebookEditorProvider {
  constructor(context) { this.context = context; }

  async resolveCustomTextEditor(document, panel) {
    const ctx = this.context, mediaUri = vscode.Uri.joinPath(ctx.extensionUri, "media");
    const webview = panel.webview;
    if (document.uri.scheme !== "file") { webview.html = `<body style="font:14px system-ui;padding:2em">Observable notebooks can only be opened from local files.</body>`; return; }

    const file = document.uri.fsPath, dir = path.dirname(file), name = path.basename(file).replace(/\.html$/i, "");
    const folder = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath ?? dir;
    const setting = vscode.workspace.getConfiguration("lop", document.uri).get("filesFolder") || "files";
    const filesDir = path.resolve(folder, setting);
    // The courses: the folder named by the setting lop.coursesFolder if it is set; else the courses that were built into the extension (media/courses, see build.mjs); else the folder courses of the workspace.
    // The Course button shows only if there is a course (<course>/course.md and <course>/material/).
    const setCourses = vscode.workspace.getConfiguration("lop", document.uri).inspect("coursesFolder"), userCourses = setCourses?.workspaceFolderValue ?? setCourses?.workspaceValue ?? setCourses?.globalValue;
    const builtIn = path.join(mediaUri.fsPath, "courses");
    const coursesDir = userCourses ? path.resolve(folder, userCourses) : fs.existsSync(builtIn) ? builtIn : path.resolve(folder, "courses");
    webview.options = {enableScripts: true, localResourceRoots: [mediaUri, vscode.Uri.file(dir), vscode.Uri.file(filesDir)]};

    const fullRange = () => new vscode.Range(0, 0, document.lineCount, 0);
    let lastOwn = null, queue = Promise.resolve(), disposed = false, reloadTimer, ready = false;
    const applyText = (text) => (queue = queue.then(async () => {   // writes from the page: one edit at a time, so undo/redo and the dirty marker work as for any text file
      if (disposed || norm(text) === norm(document.getText())) return;
      lastOwn = text;
      const edit = new vscode.WorkspaceEdit(); edit.replace(document.uri, fullRange(), text);
      await vscode.workspace.applyEdit(edit);
    }));
    const store = {
      read: (n) => (n === name ? Promise.resolve(document.getText()) : fs.promises.readFile(path.join(dir, n + ".html"), "utf8")),
      write: (n, text) => (n === name ? applyText(text) : fs.promises.writeFile(path.join(dir, n + ".html"), text))
    };
    const local = (rel) => { // a local module import: the page loads it straight from the folder
      for (const root of [filesDir, dir]) { const f = path.join(root, rel); if (fs.existsSync(f)) return webview.asWebviewUri(vscode.Uri.file(f)).toString(); }
      return "/files" + rel;
    };
    // Deleted cells: <workspace folder>/.vscode/lop/trash/<folder of the notebook, slashes as __>/<notebook>.json (the notebook's own folder when it is in no workspace)
    const trashRoot = vscode.workspace.getWorkspaceFolder(document.uri)?.uri.fsPath ?? dir;
    const trashBase = path.join(trashRoot, ".vscode", "lop", "trash"), trashDir = path.join(trashBase, path.relative(trashRoot, dir).split(path.sep).join("__") || "_");
    const core = createCore({dir, filesDir, tplDir: path.join(mediaUri.fsPath, "templates"), assetsDir: mediaUri.fsPath, store, local, trashDir, coursesDir, projectDir: folder});

    // ---- page <-> extension
    const pending = new Map(); let seq = 0;
    const send = (m) => webview.postMessage(m);
    const ask = (m, ms = 1500) => new Promise((ok) => { // a request to the page that it answers with the same id
      const id = ++seq, t = setTimeout(() => (pending.delete(id), ok(null)), ms);
      pending.set(id, (v) => (clearTimeout(t), pending.delete(id), ok(v)));
      send({...m, id});
    });
    const flush = async () => (ready ? (await ask({type: "flush"}))?.notebook ?? null : null);   // changes the page has not sent yet

    const handlers = {
      async api({method, path: p, body}) {
        const lm = /^\/api\/(r|py)\/(run|restart)$/.exec(p);   // R and Python cells (the settings lop.r.enabled, lop.python.enabled): the notebook's sessions
        if (lm && method === "POST") return langs.handle(lm[1], lm[2], file, dir, body ?? {});
        if (/\/(rename)$/.test(p) || (method === "DELETE" && !/\/trash(\/|$)/.test(p))) return {error: "Rename and delete are done in VS Code's Explorer"};
        return (await core.api(method, p, body)).body;
      },
      async file({name: rel}) {
        const f = await core.readData(rel);
        return f ? {type: f.type, bytes: new Uint8Array(f.bytes)} : {};
      },
      async saveFile({fileName, text, bytes}) {   // bytes: a binary file (the LaTeX .zip)
        const uri = await saveDialog({defaultUri: vscode.Uri.file(path.join(dir, fileName)), saveLabel: "Save"});
        if (!uri) return {};
        await vscode.workspace.fs.writeFile(uri, bytes ? Buffer.from(bytes) : Buffer.from(text, "utf8"));
        vscode.window.setStatusBarMessage(`Saved ${path.basename(uri.fsPath)}`, 3000);
        return {};
      },
      async export({kind, code, w}) {   // the Export menu of the page
        if (kind === "print") await printPdf(entry, {code, w}); else if (kind === "notebook") await exportNotebook(entry); else await exportHtml(entry);
        return {};
      },
      async openCourseFile({course, file}) {   // a file or notebook of a course (the page cannot show it): notebooks open in this editor, anything else in its default app
        const f = await core.courseFile(course, file); if (!f) return {error: "File not found"};
        if (/\.html?$/i.test(f)) await vscode.commands.executeCommand("vscode.openWith", vscode.Uri.file(f), VIEW_TYPE);
        else await vscode.env.openExternal(vscode.Uri.file(f));
        return {};
      },
      async fork({from}) {   // from: the notebook the page shows, which is this file or an info notebook ("@info/<id>", read from the extension's templates)
        const info = core.isInfo(from);
        if (!info) { const pend = await flush(); if (pend) await applyText(await core.notebookText(name, pend)); }
        const r = await core.forkNotebook(info ? from : name);
        await vscode.commands.executeCommand("vscode.openWith", vscode.Uri.file(r.path), VIEW_TYPE);
        return {};
      }
    };
    const sub = webview.onDidReceiveMessage(async (m) => {
      if (m.type === "flushed") return pending.get(m.id)?.(m);
      if (m.type === "evalResult") return pending.get(m.id)?.(m);
      if (m.type === "log") return logLine(`${name}: ${m.text}`);
      if (m.type === "ready") { ready = true; setTimeout(() => !disposed && pruneOld(trashBase), 5000); return entry.onReady?.(); }   // a few seconds after the notebook is shown, never while it opens
      const h = handlers[m.type]; if (!h) return;
      let result;
      try { result = await h(m); } catch (e) { result = {error: e.message}; logLine(`${name}: ${m.type} failed: ${e.stack ?? e.message}`); }
      if (!disposed) send({type: "result", id: m.id, result});
    });

    // ---- the file changed (undo, redo, the text editor, git, …): the page shows it again. Changes the page made itself are recognised and left alone.
    const changeSub = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document !== document || !e.contentChanges.length) return;
      if (lastOwn != null && norm(document.getText()) === norm(lastOwn)) return;
      lastOwn = null; clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => ready && send({type: "reload"}), 250);
    });
    // Saving: first ask the page for changes still waiting for its timer, so the file always has the latest state
    const saveSub = vscode.workspace.onWillSaveTextDocument((e) => {
      if (e.document !== document) return;
      e.waitUntil((async () => {
        const nb = await flush(); if (!nb) return [];
        const text = await core.notebookText(name, nb);
        if (norm(text) === norm(document.getText())) return [];
        lastOwn = text;
        return [vscode.TextEdit.replace(fullRange(), text)];
      })());
    });

    const entry = {name, core, dir, flush, send, ask, document, onReady: null, isReady: () => ready};
    editors.set(document.uri.toString(), entry);
    panel.onDidDispose(() => { disposed = true; langs?.stopNotebook(file); clearTimeout(reloadTimer); editors.delete(document.uri.toString()); sub.dispose(); changeSub.dispose(); saveSub.dispose(); });

    webview.html = await pageHtml(webview, mediaUri, name, await langs.state());
  }
}

// index.html with its libraries and scripts pointing at files inside the extension, a content security policy, and the notebook's name
async function pageHtml(webview, mediaUri, name, lang) {
  let html = await fs.promises.readFile(path.join(mediaUri.fsPath, "index.html"), "utf8");
  const uri = (f) => webview.asWebviewUri(vscode.Uri.joinPath(mediaUri, f)).toString();
  const swap = (from, to) => { if (!html.includes(from)) throw new Error(`index.html changed: cannot find ${from}`); html = html.split(from).join(to); };
  swap("https://cdn.jsdelivr.net/npm/@observablehq/runtime@5.9.9/dist/runtime.js", uri("runtime.js"));
  swap("https://cdn.jsdelivr.net/npm/@observablehq/inspector@5/dist/inspector.css", uri("inspector.css"));
  for (const f of ["editor.js", "datatable.js", "dtcode.js", "refs.js", "latex.js", "lop-marks.js", "lop-data.js"]) swap(`"./${f}"`, `"${uri(f)}"`);
  // the page's font and the standard library's packages are files of the extension (see build.mjs); without them (an old build) the page falls back to the CDNs
  if (fs.existsSync(path.join(mediaUri.fsPath, "fonts", "poppins.css"))) {
    swap(`<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n`, "");
    swap(`https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap`, uri("fonts/poppins.css"));
  }
  let libs = null;
  try { libs = {base: uri("lib").replace(/\/*$/, "/"), index: JSON.parse(fs.readFileSync(path.join(mediaUri.fsPath, "lib", "index.json"), "utf8"))}; } catch {}
  try { if (libs) libs.datasets = {base: uri("datasets").replace(/\/*$/, "/"), map: JSON.parse(fs.readFileSync(path.join(mediaUri.fsPath, "datasets", "index.json"), "utf8"))}; } catch {}
  const nonce = crypto.randomBytes(16).toString("base64"), src = webview.cspSource;
  // Cells are programs: they import from CDNs, fetch data and show images from anywhere, so https stays open; the page itself is only what the extension ships.
  const csp = [`default-src 'none'`, `script-src 'nonce-${nonce}' 'unsafe-eval' blob: ${src} https:`, `style-src 'unsafe-inline' ${src} https:`,
    `img-src data: blob: ${src} https: http:`, `font-src data: ${src} https:`, `connect-src blob: data: ${src} https: http:`, `media-src blob: data: ${src} https: http:`, `frame-src blob: data: https:`, `worker-src blob:`].join("; ");
  swap("<head>", `<head>\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
  html = html.replace("<script>try { const t = localStorage", `<script nonce="${nonce}">try { const t = localStorage`);   // the page's first-paint theme script needs the nonce too
  swap(`<script type="module">`, `<script nonce="${nonce}">window.__OBS_VSCODE__ = ${JSON.stringify({name, test: TEST, libs, langOff: lang.why})};${lang.r ? `window.__LOP_R__ = ${JSON.stringify(lang.r)};` : ""}${lang.py ? `window.__LOP_PY__ = ${JSON.stringify(lang.py)};` : ""}</script>\n<script type="module" nonce="${nonce}">`);
  return html;
}

const currentEditor = () => {
  const input = vscode.window.tabGroups.activeTabGroup.activeTab?.input;
  return input instanceof vscode.TabInputCustom && input.viewType === VIEW_TYPE ? editors.get(input.uri.toString()) : undefined;
};

export function activate(context) {
  output = vscode.window.createOutputChannel("LOP");
  langs = createLangs(context, logLine);
  context.subscriptions.push(
    output,
    vscode.window.registerCustomEditorProvider(VIEW_TYPE, new NotebookEditorProvider(context), {webviewOptions: {retainContextWhenHidden: true}, supportsMultipleEditorsPerDocument: false}),
    vscode.commands.registerCommand("lop.showOutput", () => output.show()),
    { dispose: () => langs.dispose() },
    vscode.commands.registerCommand("lop.checkR", () => langs.checkR()),
    vscode.commands.registerCommand("lop.checkPython", () => langs.checkPython()),
    vscode.commands.registerCommand("lop.setupPython", () => langs.setupPython()),
    // "Create: New LOP Notebook" (also in File ▸ New File… and the Explorer's folder menu): like New Jupyter Notebook it asks nothing —
    // Untitled-1.onb.html appears in the folder it was started from (Explorer), else the first workspace folder, and opens. Without any folder it asks where to save.
    vscode.commands.registerCommand("lop.newNotebook", async (resource) => {
      let folder = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
      if (resource instanceof vscode.Uri) {
        const st = await vscode.workspace.fs.stat(resource).then((s) => s, () => null);
        if (st) folder = st.type & vscode.FileType.Directory ? resource.fsPath : path.dirname(resource.fsPath);
      }
      let uri;
      if (folder) {
        let n = 1; while (fs.existsSync(path.join(folder, `Untitled-${n}.onb.html`))) n++;
        uri = vscode.Uri.file(path.join(folder, `Untitled-${n}.onb.html`));
      } else {
        uri = await saveDialog({defaultUri: vscode.Uri.file(path.join(process.env.HOME ?? ".", "Untitled.onb.html")), filters: {"Observable notebook": ["onb.html"]}, saveLabel: "Create Notebook"});
        if (!uri) return;
        if (!/\.onb\.html$/i.test(uri.fsPath)) uri = vscode.Uri.file(uri.fsPath.replace(/(\.onb)?(\.html?)?$/i, "") + ".onb.html");
      }
      const title = path.basename(uri.fsPath).replace(/\.onb\.html$/i, "").replace(/[_-]+/g, " ");
      await vscode.workspace.fs.writeFile(uri, Buffer.from(serialize({title, cells: [{type: "module", value: "1 + 2", pinned: true}]})));
      await vscode.commands.executeCommand("vscode.openWith", uri, VIEW_TYPE);
    }),
    vscode.commands.registerCommand("lop.exportHtml", async () => {
      const ed = currentEditor(); if (!ed) return vscode.window.showInformationMessage("Open a notebook in the LOP Notebook editor first.");
      await exportHtml(ed);
    }),
    // the page knows which code is open and how wide it is, so the command asks it to start the printing
    vscode.commands.registerCommand("lop.printPdf", () => {
      const ed = currentEditor(); if (!ed) return vscode.window.showInformationMessage("Open a notebook in the LOP Notebook editor first.");
      ed.send({type: "print"});
    })
  );
  // what the extension tests use to look into an open notebook page (only with OBS_LOCAL_TEST=1)
  return TEST ? {
    editors, hooks, pruneTrash,
    async whenReady(uri, ms = 20000) { const t = Date.now(); while (Date.now() - t < ms) { const e = editors.get(uri.toString()); if (e?.isReady()) return e; await new Promise((r) => setTimeout(r, 50)); } throw new Error("the notebook page did not become ready"); },
    evalIn: async (uri, code) => { const e = editors.get(uri.toString()); const r = await e.ask({type: "eval", code}, 15000); if (!r) throw new Error("no answer from the page"); if (r.error) throw new Error(r.error); return r.value; }
  } : undefined;
}
export function deactivate() { if (printDir) fs.rmSync(printDir, {recursive: true, force: true}); }
