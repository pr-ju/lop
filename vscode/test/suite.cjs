// Runs inside VS Code's extension host. Opens a notebook in the custom editor and drives its page through the extension's test hooks.
const vscode = require("vscode");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(what, fn, ms = 20000) {
  const t = Date.now(); let last;
  while (Date.now() - t < ms) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(100); }
  throw new Error(`timed out waiting for ${what}${last ? ": " + last.message : ""}`);
}
const cell = (type, value, extra = "") => `  <script id="X" type="${type}"${extra}>\n${value.replace(/^(?=.)/gm, "    ")}\n  </script>`;

exports.run = async () => {
  const ws = process.env.OBS_TEST_WORKSPACE, nbDir = path.join(ws, "notebooks"), filesDir = path.join(ws, "files");
  fs.mkdirSync(nbDir, {recursive: true}); fs.mkdirSync(filesDir, {recursive: true});
  fs.writeFileSync(path.join(filesDir, "pens.csv"), "species,mass\nAdelie,3700\nGentoo,5000\nAdelie,3800\nChinstrap,\"3,5\"\nGentoo,4900\n");
  fs.writeFileSync(path.join(filesDir, "mod.js"), "export const sq = (x) => x * x;\n");
  const file = path.join(nbDir, "a.onb.html"), uri = vscode.Uri.file(file);
  fs.writeFileSync(file, `<!doctype html>\n<notebook theme="cotton" readonly>\n  <title>Test notebook</title>\n${[
    cell("text/markdown", "# Test", " pinned"),
    cell("module", 'const n = view(Inputs.range([1, 5], {value: 3, step: 1}));', " pinned"),
    cell("module", 'display(Plot.barY(d3.range(n).map((i) => ({i, v: i})), {x: "i", y: "v"}).plot());', " pinned"),
    cell("module", 'const rows = await FileAttachment("pens.csv").csv();\ndisplay(html`<b id="rowcount">${rows.length}</b>`);', " pinned"),
    cell("module", 'import {sq} from "./mod.js";\ndisplay(html`<b id="sq">${sq(7)}</b>`);', " pinned"),
    cell("application/x-datatable", JSON.stringify({source: {file: "pens.csv"}, name: "pens"}), "")
  ].map((c, i) => c.replace('id="X"', `id="${i + 1}"`)).join("\n")}\n</notebook>\n`);

  const ext = vscode.extensions.getExtension("lop.lop");
  const api = await ext.activate();
  assert.ok(api?.evalIn, "the extension exposes its test hooks");
  const page = (code) => api.evalIn(uri, code);

  await vscode.commands.executeCommand("vscode.openWith", uri, "lop.notebook");
  await api.whenReady(uri);
  const doc = vscode.workspace.textDocuments.find((d) => d.uri.toString() === uri.toString());
  assert.ok(doc, "the notebook document is open");

  // ---- it renders: cells, chart, FileAttachment, a local module, the Data table
  assert.strictEqual(await until("6 cells", async () => (await page("document.querySelectorAll('#nb .cell').length")) === 6 && 6), 6);
  await until("chart svg", () => page("!!document.querySelector('#nb svg')"));
  await until("range input", () => page("!!document.querySelector('#nb input[type=range]')"));
  assert.strictEqual(await until("FileAttachment rows", () => page("document.querySelector('#rowcount')?.textContent")), "5");
  assert.strictEqual(await until("local module", () => page("document.querySelector('#sq')?.textContent")), "49");
  await until("Data table rows", async () => (await page("document.querySelectorAll('#nb .dt tbody tr').length")) >= 5);
  assert.strictEqual(await page("document.querySelectorAll('#nb .out.error').length"), 0, "no cell shows an error");
  assert.ok(!doc.isDirty, "opening a notebook does not change the file");
  console.log("ok  renders (chart, FileAttachment, local module, Data table)");

  // ---- Data table: CSV export goes through the extension's save dialog
  const csvOut = path.join(ws, "out", "pens.csv"); fs.mkdirSync(path.dirname(csvOut), {recursive: true});
  let asked; api.hooks.saveDialog = async (o) => { asked = o; return vscode.Uri.file(csvOut); };
  await page("document.querySelector('#nb .dt-export').click(); 1");
  await until("exported csv", () => fs.existsSync(csvOut));
  assert.strictEqual(path.basename(asked.defaultUri.fsPath), "pens.csv");
  const csv = fs.readFileSync(csvOut, "utf8").split("\r\n");
  assert.strictEqual(csv[0], "species,mass"); assert.strictEqual(csv.filter(Boolean).length, 6);
  assert.ok(csv.includes('Chinstrap,"3,5"'), "values are quoted");
  api.hooks.saveDialog = null;
  console.log("ok  Data table CSV export");

  // ---- editing in the page edits the document (dirty, undo-able) and keeps the notebook's own settings
  const setMd = (text) => page(`(() => { const ta = document.querySelector('#nb .cell textarea'); ta.value = ${JSON.stringify(text)}; ta.dispatchEvent(new Event('input', {bubbles: true})); return 1; })()`);
  await setMd("# Edited");
  await until("document edit", () => doc.getText().includes("# Edited"));
  await until("the dirty marker", () => doc.isDirty);   // VS Code sets it a moment after the text changes
  assert.match(doc.getText(), /<notebook theme="cotton" readonly>/, "theme and readonly survive");
  await page("(() => { const t = document.querySelector('#title'); t.value = 'Renamed: a title (with.dots)'; t.dispatchEvent(new Event('input', {bubbles: true})); return 1; })()");
  await until("title edit", () => doc.getText().includes("<title>Renamed: a title (with.dots)</title>"));
  console.log("ok  page edits become document edits");

  // ---- Save: changes that are still waiting for the page's timer are included
  await setMd("# Saved fast");
  await doc.save();
  assert.ok(fs.readFileSync(file, "utf8").includes("# Saved fast"), "the saved file has the latest edit");
  assert.ok(!doc.isDirty);
  console.log("ok  save flushes pending page edits");

  // ---- undo and redo are VS Code's: they change the document and the page follows
  await vscode.commands.executeCommand("vscode.openWith", uri, "lop.notebook");
  await setMd("# Undo me");
  await until("edit before undo", () => doc.getText().includes("# Undo me"));
  await doc.save();
  await setMd("# Then this");
  await until("second edit", () => doc.getText().includes("# Then this"));
  await vscode.commands.executeCommand("undo");
  await until("undo reaches the document", () => !doc.getText().includes("# Then this"));
  await until("undo reaches the page", () => page("document.querySelector('#nb h1')?.textContent === 'Undo me'"));
  await vscode.commands.executeCommand("redo");
  await until("redo reaches the page", () => page("document.querySelector('#nb h1')?.textContent === 'Then this'"));
  console.log("ok  undo and redo");

  // ---- the file changes outside the page (text editor, undo, git): the page follows
  const edit = new vscode.WorkspaceEdit();
  const at = doc.getText().indexOf("# Then this");
  edit.replace(uri, new vscode.Range(doc.positionAt(at), doc.positionAt(at + "# Then this".length)), "# External");
  await vscode.workspace.applyEdit(edit);
  await until("page reloads", () => page("document.querySelector('#nb h1')?.textContent === 'External'"));
  assert.strictEqual(await page("document.querySelector('#title').value"), "Renamed: a title (with.dots)");
  console.log("ok  outside changes reach the page");

  // ---- Fork: a copy opens in a new editor
  await page("document.querySelector('#fork').click(); 1");
  const forked = await until("fork file", () => fs.readdirSync(nbDir).find((f) => /Fork\.onb\.html$/.test(f)));
  assert.match(fs.readFileSync(path.join(nbDir, forked), "utf8"), /<title>Renamed: a title \(with\.dots\) Fork<\/title>/);
  await until("fork editor", () => api.editors.has(vscode.Uri.file(path.join(nbDir, forked)).toString()));
  console.log("ok  fork opens a copy:", forked);

  // ---- screenshots (only when test/shots.mjs runs this): the page in a light and a dark VS Code theme
  if (process.env.OBS_SHOTS) {
    const cfg = vscode.workspace.getConfiguration("workbench");
    await vscode.window.showTextDocument(doc.uri, {viewColumn: vscode.ViewColumn.One}).catch(() => {});
    await vscode.commands.executeCommand("vscode.openWith", uri, "lop.notebook");
    for (const [name, theme] of [["light", "Default Light Modern"], ["dark", "Default Dark Modern"]]) {
      await cfg.update("colorTheme", theme, vscode.ConfigurationTarget.Global);
      await sleep(1500);
      await page("document.querySelector('#outlinebtn').click(); 1");     // outline open: also shows the slide-in panel
      fs.writeFileSync(path.join(ws, name + ".ready"), "");
      await until("screenshot " + name, () => fs.existsSync(path.join(ws, name + ".done")), 60000);
      await page("document.querySelector('#outlinebtn').click(); 1");
    }
  }

  // ---- a notebook whose file name ends in just .onb opens too
  const plain = path.join(ws, "plain.onb");
  fs.writeFileSync(plain, `<!doctype html>\n<notebook theme="air">\n  <title>Plain onb</title>\n${cell("text/markdown", "# Plain", " pinned").replace('id="X"', 'id="1"')}\n</notebook>\n`);
  await vscode.commands.executeCommand("vscode.openWith", vscode.Uri.file(plain), "lop.notebook");
  await api.whenReady(vscode.Uri.file(plain));
  await until("plain .onb renders", async () => (await api.evalIn(vscode.Uri.file(plain), "document.querySelector('#nb h1')?.textContent")) === "Plain");
  console.log("ok  a .onb file opens");

  // ---- Add Data File: a chosen file is copied into the files folder and shown as a Data table cell (the file dialog itself can't be driven, so the chosen file is handed to the page's file input)
  const plainUri = vscode.Uri.file(plain);
  await api.evalIn(plainUri, `(() => { const click = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type !== "file") click.call(this); };
    document.querySelector("#adddata").click();
    const dt = new DataTransfer(); dt.items.add(new File(["city,pop\\nBerlin,3.7\\nRome,2.8\\n"], "cities.csv", {type: "text/csv"}));
    const input = document.querySelector("input[type=file]"); input.files = dt.files; input.dispatchEvent(new Event("change"));
    HTMLInputElement.prototype.click = click; return true; })()`);
  await until("the file is copied into the files folder", () => fs.existsSync(path.join(filesDir, "cities.csv")));
  await until("a Data table cell shows it", async () => (await api.evalIn(plainUri, "document.querySelector('#nb .cell-dt')?.innerText.includes('Berlin')")) === true);
  console.log("ok  Add Data File: copied into files/, shown as a Data table");

  // ---- the standard library's packages and the font are the extension's own files: nothing is requested from a CDN
  const external = () => page("performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /jsdelivr|esm\\.sh|unpkg|googleapis|gstatic|observableusercontent/.test(n))");
  assert.deepStrictEqual(await external(), [], "d3, Plot, Inputs and the font come from the extension");
  const libsFile = path.join(nbDir, "libs.onb.html"), libsUri = vscode.Uri.file(libsFile);
  const b = (id, expr) => "display(html`<b id=\"" + id + "\">${" + expr + "}</b>`);";
  const libCells = [
    "display(tex`E=mc^2`);",                                              // KaTeX: script, stylesheet and fonts
    b("lodash", "_.chunk([1, 2, 3, 4], 2).length"),
    b("aq", "aq.table({a: [1, 2, 3]}).numRows()"),
    b("topojson", "typeof topojson.feature"),
    b("arrow", "typeof Arrow.Table"),
    b("leaflet", "typeof L.map"),
    b("vl", "typeof vl.markBar"),                                         // vega + vega-lite + vega-lite-api, which ask for each other by bare name
    b("sqlite", "typeof (await SQLite).Database"),                        // sql.js: script and .wasm file
    "display(await dot`digraph {a -> b}`);",                              // Graphviz
    "display(await mermaid`graph TD; A-->B;`);",                          // Mermaid
    "display(md`**bold** text`);"
  ];
  fs.writeFileSync(libsFile, `<!doctype html>\n<notebook theme="air">\n  <title>Libraries</title>\n${libCells.map((c, i) => cell("module", c, " pinned").replace('id="X"', `id="${i + 1}"`)).join("\n")}\n</notebook>\n`);
  await vscode.commands.executeCommand("vscode.openWith", libsUri, "lop.notebook");
  await api.whenReady(libsUri);
  const inLibs = (code) => api.evalIn(libsUri, code);
  const shown = (sel) => until("libs: " + sel, () => inLibs(`document.querySelector(${JSON.stringify(sel)})?.textContent`), 40000);
  assert.strictEqual(await shown("#lodash"), "2"); assert.strictEqual(await shown("#aq"), "3"); assert.strictEqual(await shown("#topojson"), "function");
  assert.strictEqual(await shown("#arrow"), "function"); assert.strictEqual(await shown("#leaflet"), "function"); assert.strictEqual(await shown("#vl"), "function");
  assert.strictEqual(await shown("#sqlite"), "function");
  await until("KaTeX", () => inLibs("!!document.querySelector('#nb .katex')"), 40000).catch(async (e) => { throw new Error(e.message + "\n" + (await inLibs("[...document.querySelectorAll('#nb .cell')].slice(0, 2).map((c) => (c.querySelector('.out')?.outerHTML ?? 'no .out').slice(0, 700)).join('\\n---\\n')"))); });
  await until("Graphviz", () => inLibs("!!document.querySelector('#nb svg title')"), 40000);
  await until("Mermaid", () => inLibs("!!document.querySelector('#nb svg[id^=\"mermaid\"], #nb svg[id^=\"m\"] .node, #nb .node')"), 40000);
  await until("md", () => inLibs("document.querySelector('#nb strong')?.textContent === 'bold'"), 40000);
  // "Add Data Table" in the bar above the first cell: a Data table cell appears at the top and shows its rows
  assert.deepStrictEqual(await inLibs("[...document.querySelector('#nb .add').querySelectorAll('button')].map((x) => x.textContent).slice(1, 4)"), ["+ Example Chart", "+ Data Table", "+ Data File"], "the bar order");
  await inLibs("document.querySelector('#nb .add .dtx').click(); 1");
  await until("Add Data Table", () => inLibs("document.querySelectorAll('#nb .cell').length === 12 && document.querySelectorAll('#nb .cell')[0].querySelectorAll('.dt tbody tr').length > 10"), 40000);
  assert.strictEqual(await inLibs("document.querySelector('#nb .out.error')?.textContent ?? ''"), "", "the new table shows no error");
  assert.strictEqual(await inLibs("document.querySelectorAll('#nb .out.error').length"), 0, "no library cell shows an error");
  // (the "+ Data Table" cell above uses the built-in `penguins` dataset: it comes from the local copy in media/datasets, not from Observable's file host)
  assert.deepStrictEqual(await api.evalIn(libsUri, "performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /jsdelivr|esm\\.sh|unpkg|googleapis|gstatic|observableusercontent/.test(n))"), [], "no library or sample dataset came from the internet");
  console.log("ok  standard library and font are local");

  // ---- a deleted cell can be brought back: with the page's Undo button, and with VS Code's own Undo
  const libsDoc = vscode.workspace.textDocuments.find((d) => d.uri.toString() === libsUri.toString());
  await vscode.commands.executeCommand("vscode.openWith", libsUri, "lop.notebook");
  const cellCount = () => inLibs("document.querySelectorAll('#nb .cell').length");
  const n0 = await cellCount(), deleteLodashCell = () => inLibs("(() => { const b = document.querySelector('#lodash').closest('.cell').querySelector('.del'); b.click(); b.click(); return 1; })()");
  await deleteLodashCell();
  await until("the cell is deleted from the file", () => !libsDoc.getText().includes("_.chunk"));
  assert.match(await inLibs("document.querySelector('#toast').textContent"), /deleted.*Undo/, "the page offers Undo");
  await inLibs("document.querySelector('#toast button').click(); 1");
  await until("Undo button brings it back", () => libsDoc.getText().includes("_.chunk") && inLibs("!!document.querySelector('#lodash')"));
  assert.strictEqual(await cellCount(), n0, "same number of cells again");
  await deleteLodashCell();
  await until("deleted again", () => !libsDoc.getText().includes("_.chunk"));
  await vscode.commands.executeCommand("undo");
  await until("VS Code's Undo brings it back", () => libsDoc.getText().includes("_.chunk"));
  await until("the page shows it again", () => inLibs("!!document.querySelector('#lodash')"));
  assert.strictEqual(await cellCount(), n0, "same number of cells after VS Code's Undo");
  console.log("ok  deleted cell: Undo button and VS Code's Undo");

  // ---- the page follows the VS Code theme: its background is the editor's own, and it is dark exactly when the theme is dark
  const themeState = () => inLibs(`(() => { const px = (c) => { const k = document.createElement("canvas"); k.width = k.height = 1; const g = k.getContext("2d"); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].join(","); };
    const e = document.createElement("div"); e.style.background = "var(--vscode-editor-background)"; document.body.append(e); const editorBg = px(getComputedStyle(e).backgroundColor); e.remove();
    return JSON.stringify({vst: document.documentElement.classList.contains("vst"), dark: document.documentElement.classList.contains("dark"), vscDark: document.body.classList.contains("vscode-dark") || document.body.classList.contains("vscode-high-contrast"), page: px(getComputedStyle(document.body).backgroundColor), editorBg}); })()`).then(JSON.parse);
  for (const [name, dark] of [["Default Dark Modern", true], ["Default Light Modern", false]]) {
    await vscode.workspace.getConfiguration("workbench").update("colorTheme", name, vscode.ConfigurationTarget.Global);
    const st = await until("the page follows " + name, async () => { const t = await themeState(); return t.dark === dark && t.vscDark === dark && t; }, 20000);
    assert.ok(st.vst, "VS Code mode"); assert.strictEqual(st.page, st.editorBg, name + ": the page has the editor's background");
  }
  console.log("ok  the page follows the VS Code theme (dark and light)");

  // ---- Deleted cells: kept in <workspace>/.vscode/lop/trash/, restorable from the list, and removed for real after 30 days
  const trashRoot = path.join(ws, ".vscode", "lop", "trash"), trashFile = path.join(trashRoot, "notebooks", "libs.onb.json");
  await vscode.commands.executeCommand("vscode.openWith", libsUri, "lop.notebook");
  await until("a settled page", () => inLibs("!!document.querySelector('#lodash')"));
  await deleteLodashCell();
  await until("the cell is deleted from the file", () => !libsDoc.getText().includes("_.chunk"));
  const kept = await until("the deleted cell is kept in .vscode/lop/trash", () => fs.existsSync(trashFile) && JSON.parse(fs.readFileSync(trashFile, "utf8")).filter((e) => e.cell.value.includes("_.chunk")));
  assert.ok(kept.length >= 1, "the entry is in the file");
  await inLibs("document.querySelector('#trashbtn').click(); 1");
  await until("the list shows it", () => inLibs("[...document.querySelectorAll('#trash .tr pre')].some((p) => p.textContent.includes('_.chunk'))"));
  await inLibs("[...document.querySelectorAll('#trash .tr')].find((r) => r.querySelector('pre').textContent.includes('_.chunk')).querySelector('.restore').click(); 1");
  await until("Restore from the list puts the cell back", () => libsDoc.getText().includes("_.chunk") && inLibs("!!document.querySelector('#lodash')"));
  await until("and takes it off the list", () => !fs.existsSync(trashFile) || JSON.parse(fs.readFileSync(trashFile, "utf8")).filter((e) => e.cell.value.includes("_.chunk")).length < kept.length);
  // the 30 days: an old entry goes, a recent one stays, a file with only old entries disappears
  const oldAt = new Date(Date.now() - 31 * 864e5).toISOString(), freshAt = new Date(Date.now() - 2 * 864e5).toISOString(), blank = {type: "module", value: "1", pinned: false, open: false, hidden: false, attrs: {}};
  fs.mkdirSync(path.join(trashRoot, "notebooks"), {recursive: true});
  fs.writeFileSync(trashFile, JSON.stringify([{id: "o1", at: oldAt, index: 0, cell: blank}, {id: "f1", at: freshAt, index: 0, cell: blank}]));
  fs.mkdirSync(path.join(trashRoot, "other"), {recursive: true}); fs.writeFileSync(path.join(trashRoot, "other", "x.json"), JSON.stringify([{id: "o2", at: oldAt, index: 0, cell: blank}]));
  assert.strictEqual(await api.pruneTrash(trashRoot, 30), 2, "two old entries removed");
  assert.deepStrictEqual(JSON.parse(fs.readFileSync(trashFile, "utf8")).map((e) => e.id), ["f1"], "the recent one stays");
  assert.ok(!fs.existsSync(path.join(trashRoot, "other")), "a file with only old entries, and its folder, are gone");
  console.log("ok  deleted cells: kept in .vscode/lop/trash, restorable, removed after 30 days");

  // ---- commands: New Notebook, Export as HTML (the fork is the active editor)
  // New Observable Notebook asks nothing: Untitled-1.onb.html in the workspace folder (then -2), or in the folder it was started from
  let dialogs = 0; api.hooks.saveDialog = async () => (dialogs++, undefined);
  await vscode.commands.executeCommand("lop.newNotebook");
  const fresh = path.join(ws, "Untitled-1.onb.html");
  assert.ok(fs.existsSync(fresh) && /<title>Untitled 1<\/title>/.test(fs.readFileSync(fresh, "utf8")), "New Observable Notebook writes Untitled-1.onb.html");
  await api.whenReady(vscode.Uri.file(fresh));
  await vscode.commands.executeCommand("lop.newNotebook");
  assert.ok(fs.existsSync(path.join(ws, "Untitled-2.onb.html")), "a second one is Untitled-2");
  const sub = path.join(ws, "sub"); fs.mkdirSync(sub);
  await vscode.commands.executeCommand("lop.newNotebook", vscode.Uri.file(sub));
  assert.ok(fs.existsSync(path.join(sub, "Untitled-1.onb.html")), "started from a folder, it is created there");
  assert.strictEqual(dialogs, 0, "no dialog when a folder is open");
  await vscode.commands.executeCommand("vscode.openWith", vscode.Uri.file(fresh), "lop.notebook");
  await api.whenReady(vscode.Uri.file(fresh));
  const exported = path.join(ws, "export.html");
  api.hooks.saveDialog = async () => vscode.Uri.file(exported);
  await vscode.commands.executeCommand("lop.exportHtml");
  const page1 = fs.readFileSync(exported, "utf8");
  assert.ok(page1.includes('id="nb-data"') && page1.includes("<title>Untitled 1</title>"), "the export is a stand-alone page");
  console.log("ok  New Observable Notebook and Export as HTML");
  // Print / Save as PDF: the print page is written to a temporary file and handed to the browser, from the command and from the page's Export menu
  let opened = null; api.hooks.openExternal = async (u) => ((opened = u), true);
  await vscode.commands.executeCommand("lop.printPdf");
  await until("the command writes the print page and opens it", () => opened);
  const printed = fs.readFileSync(opened.fsPath, "utf8");
  assert.ok(opened.fsPath.endsWith("Untitled-1.print.html") && printed.includes('"print":{') && printed.includes("startPrint"), "the page has the print settings and the print script");
  opened = null;
  await api.evalIn(vscode.Uri.file(fresh), "document.querySelector('#exportbtn').click(); document.querySelector('#exportmenu [data-k=print]').click()");
  await until("the Export menu prints too", () => opened);
  assert.strictEqual(await api.evalIn(vscode.Uri.file(fresh), "[...document.querySelectorAll('#exportmenu [data-k]')].map((e) => e.dataset.k).join()"), "notebook,download,print,latex", "no preview link in VS Code");
  const copy = path.join(ws, "copy.onb.html"); api.hooks.saveDialog = async () => vscode.Uri.file(copy);
  await api.evalIn(vscode.Uri.file(fresh), "document.querySelector('#exportbtn').click(); document.querySelector('#exportmenu [data-k=notebook]').click()");
  await until("the notebook file is exported", () => fs.existsSync(copy) && fs.readFileSync(copy, "utf8") === fs.readFileSync(fresh, "utf8"));
  api.hooks.openExternal = null;
  console.log("ok  Print / Save as PDF");
  // Export LaTeX: a chart with a caption becomes a PDF in the .zip, which goes through a save dialog
  const texNb = path.join(nbDir, "latex.onb.html"), texUri = vscode.Uri.file(texNb), texZip = path.join(ws, "latex.zip");
  fs.writeFileSync(texNb, `<!doctype html>\n<notebook theme="air">\n  <title>LaTeX</title>\n  <script id="7" type="module" pinned>\n    //| label: bars\n    //| caption: Three bars.\n    Plot.barY([3, 1, 2]).plot()\n  </script>\n</notebook>\n`);
  api.hooks.saveDialog = async () => vscode.Uri.file(texZip);
  await vscode.commands.executeCommand("vscode.openWith", texUri, "lop.notebook");
  await until("the chart has its caption", async () => (await api.evalIn(texUri, "document.querySelector('.lop-caption')?.textContent")) === "Figure 1: Three bars.");
  await api.evalIn(texUri, "document.querySelector('#exportbtn').click(); document.querySelector('#exportmenu [data-k=latex]').click()");
  await until("the .zip is saved", () => fs.existsSync(texZip) && fs.statSync(texZip).size > 500);
  const zipped = fs.readFileSync(texZip);
  assert.ok(zipped.subarray(0, 2).toString() === "PK" && zipped.includes("main.tex") && zipped.includes("figures/bars.pdf"), "main.tex and the figure as PDF");
  console.log("ok  Export LaTeX");
  // ---- the Notebook Kit's built-in sample datasets: plain variables in every notebook (local copies in media/datasets)
  const dsFile = path.join(nbDir, "datasets.onb.html"), dsUri = vscode.Uri.file(dsFile);
  fs.writeFileSync(dsFile, `<!doctype html>\n<notebook theme="air">\n  <title>Datasets</title>\n${[b("penguins", "penguins.length"), b("pizza", "pizza.length")].map((c, i) => cell("module", c, " pinned").replace('id="X"', `id="${i + 1}"`)).join("\n")}\n</notebook>\n`);
  await vscode.commands.executeCommand("vscode.openWith", dsUri, "lop.notebook");
  await api.whenReady(dsUri);
  const dsShown = (sel) => until("datasets: " + sel, () => api.evalIn(dsUri, `document.querySelector(${JSON.stringify(sel)})?.textContent`), 60000);
  assert.strictEqual(await dsShown("#penguins"), "344"); assert.strictEqual(await dsShown("#pizza"), "29853");
  console.log("ok  built-in sample datasets (penguins, pizza)");
  // ---- Lop Charts and the Coordinator: the charts render, a selection in one reaches the others and the Data table; Stats and the Titanic data
  const lopFile = path.join(nbDir, "lop.onb.html"), lopUri = vscode.Uri.file(lopFile);
  const lopCells = [
    'const co = Coordinator(penguins);',
    'display(Plot.plot({marks: [Lop.paracoords(co, {attr: ["flipper_length_mm", "body_mass_g"], stroke: "species"})]}));',
    'display(Plot.plot({marks: [Lop.splom(co, {attr: ["culmen_length_mm", "body_mass_g"], fill: "species"})]}));',
    'display(Plot.plot({marks: [Lop.parasets(co, {attr: ["species", "island"], fill: "species"})]}));',
    'display(DataTable(co));',
    'display(html`<b id="stats">${Stats(penguins, {by: "species"}).value.length}</b>`);',
    'display(html`<b id="titanic">${titanic.length}</b>`);',
    'co.select("test", [0, 1, 2]); display(html`<b id="sel">${co.selected.length}</b>`);'
  ];
  fs.writeFileSync(lopFile, `<!doctype html>\n<notebook theme="air">\n  <title>Lop</title>\n${lopCells.map((c, i) => cell("module", c, " pinned").replace('id="X"', `id="${i + 1}"`)).join("\n")}\n</notebook>\n`);
  await vscode.commands.executeCommand("vscode.openWith", lopUri, "lop.notebook");
  await api.whenReady(lopUri);
  const lp = (code) => api.evalIn(lopUri, code);
  await until("paracoords lines", async () => (await lp("document.querySelectorAll('#nb g[aria-label=\"line\"] path').length")) > 300, 60000);
  await until("splom dots", async () => (await lp("document.querySelectorAll('#nb g[aria-label=\"dot\"] circle').length")) > 300, 60000);
  await until("parasets ribbons", async () => (await lp("document.querySelectorAll('#nb g.lop-ribbons path').length")) > 0, 60000);
  assert.strictEqual(await until("selection", () => lp("document.querySelector('#sel')?.textContent")), "3");
  await until("selected rows in the Data table", async () => (await lp("document.querySelectorAll('#nb .dt tbody tr.co-sel').length")) === 3);
  assert.strictEqual(await until("Stats", () => lp("document.querySelector('#stats')?.textContent")), "12");
  assert.strictEqual(await until("titanic", () => lp("document.querySelector('#titanic')?.textContent")), "2201");
  assert.strictEqual(await lp("document.querySelectorAll('#nb .out.error').length"), 0, "no Lop cell shows an error");
  console.log("ok  Lop Charts, Coordinator (selection reaches the Data table), Stats, Titanic data");
  // ---- the console of a cell: on demand, shown under the output, removed again when it is turned off; an error shows where it happens
  const consFile = path.join(nbDir, "console.onb.html"), consUri = vscode.Uri.file(consFile);
  fs.writeFileSync(consFile, `<!doctype html>\n<notebook theme="air">\n  <title>Console</title>\n${[
    'console.log("hello", 42);\nconsole.warn("careful");\ndisplay("shown");',
    'const a = 1;\ndisplay(a.foo.bar);',
    'console.log([{a: "x"}, {b: 34}])'   // one expression: the runtime asks for a fresh evaluation more than once, the message must survive that
  ].map((c, i) => cell("module", c, " pinned").replace('id="X"', `id="${i + 1}"`)).join("\n")}\n</notebook>\n`);
  await vscode.commands.executeCommand("vscode.openWith", consUri, "lop.notebook");
  await api.whenReady(consUri);
  const inCons = (code) => api.evalIn(consUri, code);
  await until("the cells run", () => inCons("document.querySelectorAll('#nb .cell .out').length === 3 && document.querySelectorAll('#nb .out.error').length === 1"));
  assert.strictEqual(await inCons("document.querySelectorAll('.cconsole').length"), 0, "no console until it is turned on");
  await inCons("document.querySelectorAll('#nb .cell')[0].querySelector('.cons').click(); 1");
  await until("the console rows", () => inCons("[...document.querySelectorAll('#nb .cell')[0].querySelectorAll('.crow')].map((r) => r.className.replace('crow ', '') + ':' + r.innerText.replace(/\\s+/g, ' ').trim()).join('|') === 'log:hello 42|warn:careful'"));
  await inCons("document.querySelectorAll('#nb .cell')[0].querySelector('.cons').click(); 1");
  assert.strictEqual(await inCons("document.querySelectorAll('.cconsole').length"), 0, "turned off: the console is removed from the page");
  await inCons("document.querySelectorAll('#nb .cell')[2].querySelector('.cons').click(); 1");
  await until("a single-expression cell logs into its console, also when run again", async () => { await inCons("document.querySelectorAll('#nb .cell')[2].querySelector('.run').click(); 1"); await sleep(600); return (await inCons("document.querySelectorAll('#nb .cell')[2].querySelectorAll('.crow').length")) === 1; });
  assert.strictEqual(await inCons("document.querySelector('#nb .errtok')?.textContent"), "bar", "the exact place of the error is marked");
  assert.match(await inCons("document.querySelector('#nb .errloc')?.textContent ?? ''"), /Line 2, column 15/);
  console.log("ok  cell console and the place of an error");
  // ---- R and Python cells: off until the settings say so; then they run in sessions of the extension host
  const langFile = (n) => path.join(nbDir, n + ".onb.html"), langCells = (cells) => `<!doctype html>\n<notebook theme="air">\n  <title>Languages</title>\n${cells.map(([t, v], i) => cell(t, v, " pinned").replace('id="X"', `id="${i + 1}"`)).join("\n")}\n</notebook>\n`;
  const pyEnv = path.resolve(__dirname, "..", "..", ".venv-lop"), rscript = ["/opt/homebrew/bin/Rscript", "/usr/local/bin/Rscript", "/usr/bin/Rscript"].find((p) => fs.existsSync(p));
  const langCellsList = [["text/x-python", "x = 6 * 7\nprint(x)\nx"], ["module", 'const v = await Py.json("x");\ndisplay(html`<b id="pyx">${v}</b>`);'],
    ["text/x-r", "y <- 6 * 7\nprint(y)"], ["module", 'const w = await R.json("y");\ndisplay(html`<b id="ry">${w}</b>`);']];
  fs.writeFileSync(langFile("off"), langCells(langCellsList)); const offUri = vscode.Uri.file(langFile("off"));
  await vscode.commands.executeCommand("vscode.openWith", offUri, "lop.notebook"); await api.whenReady(offUri);
  await until("the off message of Python", async () => /Python cells are off/.test(await api.evalIn(offUri, "document.querySelectorAll('#nb .cell')[0]?.innerText ?? ''")));
  assert.strictEqual(await api.evalIn(offUri, "document.querySelector('#runmore').hidden"), true, "no Restart ▾ next to Run all while R and Python are off");
  console.log("ok  R and Python cells are off by default (with the way to turn them on)");
  const conf = vscode.workspace.getConfiguration("lop");
  await conf.update("python.enabled", true, vscode.ConfigurationTarget.Global); await conf.update("python.path", pyEnv, vscode.ConfigurationTarget.Global);
  if (rscript) await conf.update("r.enabled", true, vscode.ConfigurationTarget.Global);
  fs.writeFileSync(langFile("on"), langCells(langCellsList)); const onUri = vscode.Uri.file(langFile("on"));
  await vscode.commands.executeCommand("vscode.openWith", onUri, "lop.notebook"); await api.whenReady(onUri);
  const inLang = (code) => api.evalIn(onUri, code);
  assert.strictEqual(await until("Python runs (print, last value, Py.json)", () => inLang("document.querySelector('#pyx')?.textContent"), 90000), "42");
  assert.match(await inLang("document.querySelectorAll('#nb .cell')[0].querySelector('.out').innerText"), /42/);
  assert.strictEqual(await inLang("document.querySelector('#runmore').hidden"), false, "the Restart ▾ next to Run all shows for a notebook with Python cells");
  if (rscript) assert.strictEqual(await until("R runs", () => inLang("document.querySelector('#ry')?.textContent"), 60000), "42");
  assert.strictEqual(await inLang("document.querySelectorAll('#nb .out.error').length"), rscript ? 0 : 2, "no language cell shows an error");
  await inLang("document.querySelector('.add .more').click(); 1");
  await until("the Add menu offers Python cells", async () => { const m = await inLang("[...document.querySelectorAll('#addmenu .mi b')].map((b) => b.textContent).join('|')"); return /Python JS Hybrid/.test(m) && /Python in JavaScript/.test(m); });
  console.log("ok  Python" + (rscript ? " and R" : "") + " cells run in the extension (settings lop.python.enabled / lop.r.enabled)");
  await conf.update("python.enabled", undefined, vscode.ConfigurationTarget.Global); await conf.update("python.path", undefined, vscode.ConfigurationTarget.Global); await conf.update("r.enabled", undefined, vscode.ConfigurationTarget.Global);
  // ---- info notebooks (templates/info): the Chart Collection's info tag opens one in the same editor, read only; Back returns; Fork copies it into the folder
  const infoNb = langFile("infohost"); fs.writeFileSync(infoNb, langCells([["module", "1 + 1"]])); const infoUri = vscode.Uri.file(infoNb);
  await vscode.commands.executeCommand("vscode.openWith", infoUri, "lop.notebook"); await api.whenReady(infoUri);
  const inInfo = (code) => api.evalIn(infoUri, code), infoDoc = vscode.workspace.textDocuments.find((d) => d.uri.toString() === infoUri.toString()), before = infoDoc.getText();
  await inInfo("document.querySelector('#lecture').click(); 1");
  await until("the info tag in the Chart Collection", () => inInfo("!!document.querySelector('#lecturemenu .info[data-info=\"scatterplot-matrix-lop\"]')"));
  await inInfo("document.querySelector('#lecturemenu .info[data-info=\"scatterplot-matrix-lop\"]').click(); 1");
  await until("the info notebook renders", async () => (await inInfo("document.querySelectorAll('#nb g[aria-label=\"dot\"] circle').length")) > 300, 60000);
  assert.strictEqual(await inInfo("document.documentElement.classList.contains('readonly') && !document.querySelector('#infobar').hidden"), true, "read only, with the info bar");
  await inInfo("(() => { const t = document.querySelector('#title'); t.value = 'Changed'; t.dispatchEvent(new Event('input', {bubbles: true})); return 1; })()"); await sleep(1000);   // a change that would be saved in any other notebook
  assert.strictEqual(infoDoc.getText(), before, "the editor's own file is not touched while an info notebook is shown");
  await inInfo("document.querySelector('#fork').click(); 1");
  const infoFork = path.join(nbDir, "Scatterplot_matrix_Fork.onb.html");
  await until("the fork of the info notebook", () => fs.existsSync(infoFork));
  assert.doesNotMatch(fs.readFileSync(infoFork, "utf8"), /<notebook[^>]*readonly/, "the fork can be changed");
  await inInfo("document.querySelector('#infobar .ibback').click(); 1");
  await until("Back to the notebook", () => inInfo("document.querySelector('#infobar').hidden && document.querySelector('#title').value === 'Languages'"));
  assert.strictEqual(infoDoc.getText(), before, "the editor's own file is unchanged after Back");
  console.log("ok  info notebooks: open from the Chart Collection, read only, Fork, Back");
  // ---- courses (the folder courses/ of the workspace): the Course button appears only if there is a course; its panel lists the lectures; a notebook of the material opens read only
  const courseDir = path.join(ws, "courses", "demo"); fs.mkdirSync(path.join(courseDir, "material"), {recursive: true});
  fs.writeFileSync(path.join(courseDir, "course.md"), "# Demo course\n\n## 1. Start\nnotes: The first lecture\nslides: s1.pdf\nvideo: https://example.org/v1\nnotebook: nb1.onb.html\nexercise: nothere.pdf\n");
  fs.writeFileSync(path.join(courseDir, "material", "s1.pdf"), "%PDF-1.4\n"); fs.writeFileSync(path.join(courseDir, "material", "extra.pdf"), "%PDF-1.4\n");
  fs.writeFileSync(path.join(courseDir, "material", "nb1.onb.html"), `<!doctype html>\n<notebook theme="air" readonly>\n  <title>Course notebook one</title>\n  <script id="1" type="text/markdown">\n    # Hello course\n  </script>\n</notebook>\n`);
  const courseNb = langFile("coursehost"); fs.writeFileSync(courseNb, langCells([["module", "1 + 1"]])); const courseUri = vscode.Uri.file(courseNb);
  await vscode.commands.executeCommand("vscode.openWith", courseUri, "lop.notebook"); await api.whenReady(courseUri);
  const inCourse = (code) => api.evalIn(courseUri, code);
  await until("the Course button", () => inCourse("!document.querySelector('#coursebtn').hidden"));
  await inCourse("document.querySelector('#coursebtn').click(); 1");
  await until("the lectures in the panel", () => inCourse("document.querySelectorAll('#coursemenu .lec').length === 2"));   // the lecture, and "More material" with extra.pdf
  assert.strictEqual(await inCourse("document.querySelectorAll('#coursemenu .cchip.miss').length"), 1, "the exercise that does not exist is marked");
  assert.strictEqual(await inCourse("document.querySelectorAll('#coursemenu .cchip').length"), 5);
  await inCourse("document.querySelector('#coursemenu a.cchip[data-nb]').click(); 1");
  await until("the course notebook", () => inCourse("document.documentElement.classList.contains('readonly') && document.querySelector('#title').value === 'Course notebook one' && document.querySelector('#ibkind').textContent === 'Course notebook'"));
  assert.ok(!(await inCourse("document.querySelector('#coursemenu').classList.contains('show')")), "the panel closes");
  console.log("ok  courses: Course button, panel, a notebook of the material opens read only");
  // ---- courses built into the extension (media/courses, made by build.mjs from LOP_COURSES): they are used instead of a courses folder of the workspace, and the students see no path
  const builtInDir = path.join(ext.extensionPath, "media", "courses", "shipped"); fs.mkdirSync(path.join(builtInDir, "material"), {recursive: true});
  try {
    fs.writeFileSync(path.join(builtInDir, "course.md"), "# Shipped course\n\n## 1. Only lecture\nslides: x.pdf\nnotebook: nb.onb.html\n");
    fs.writeFileSync(path.join(builtInDir, "material", "x.pdf"), "%PDF-1.4\n");
    fs.writeFileSync(path.join(builtInDir, "material", "nb.onb.html"), `<!doctype html>\n<notebook theme="air" readonly>\n  <title>Shipped notebook</title>\n  <script id="1" type="text/markdown">\n    # Shipped\n  </script>\n</notebook>\n`);
    const shippedNb = langFile("shippedhost"); fs.writeFileSync(shippedNb, langCells([["module", "1 + 1"]])); const shippedUri = vscode.Uri.file(shippedNb);
    await vscode.commands.executeCommand("vscode.openWith", shippedUri, "lop.notebook"); await api.whenReady(shippedUri);
    const inShipped = (code) => api.evalIn(shippedUri, code);
    await until("the Course button (built-in course)", () => inShipped("!document.querySelector('#coursebtn').hidden"));
    await inShipped("document.querySelector('#coursebtn').click(); 1");
    await until("the built-in course in the panel", () => inShipped("document.querySelector('#coursemenu .ch b')?.textContent === 'Shipped course' && document.querySelectorAll('#coursemenu .cchip').length === 2"));
    assert.ok(!(await inShipped("document.querySelector('#coursemenu').innerText.includes('Demo course')")), "the workspace's own courses folder is not mixed in");
    await inShipped("document.querySelector('#coursemenu a.cchip[data-nb]').click(); 1");
    await until("the built-in course notebook", () => inShipped("document.documentElement.classList.contains('readonly') && document.querySelector('#title').value === 'Shipped notebook'"));
    console.log("ok  courses built into the extension (media/courses)");
  } finally { fs.rmSync(path.join(ext.extensionPath, "media", "courses"), {recursive: true, force: true}); }
  console.log("all extension checks passed");
};
