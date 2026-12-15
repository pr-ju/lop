// R and Python for the notebooks of the extension: the settings, finding R and Python on this computer, the commands
// "LOP: Check R", "LOP: Check Python environment" and "LOP: Set up Python environment", and the sessions the cells run in.
// The engines are the ones of the web app's server (session.js, rlang.js, pylang.js).
import * as vscode from "vscode";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {createR, probeR} from "../../rlang.js";
import {createPy, probePython, pythonOf, venvPython, PACKAGES} from "../../pylang.js";

const cfg = () => vscode.workspace.getConfiguration("lop");
const exists = (p) => { try { return fs.existsSync(p); } catch { return false; } };
const WIN = process.platform === "win32";

// ---------------------------------------------------------------- R
const R_PLACES = WIN ? [] : ["/opt/homebrew/bin/Rscript", "/usr/local/bin/Rscript", "/usr/bin/Rscript", "/Library/Frameworks/R.framework/Resources/bin/Rscript"];
function rPlaces() {   // Rscript in the usual places of Windows (C:\Program Files\R\R-x.y.z\bin\Rscript.exe)
  const out = [...R_PLACES];
  if (WIN) for (const base of [process.env.ProgramFiles, process.env["ProgramFiles(x86)"]].filter(Boolean)) {
    try { for (const d of fs.readdirSync(path.join(base, "R")).sort().reverse()) out.push(path.join(base, "R", d, "bin", "Rscript.exe"), path.join(base, "R", d, "bin", "x64", "Rscript.exe")); } catch {}
  }
  return out;
}
// -> [{rscript, where, version?, error?}] in the order they are tried; the first without an error is the one to use
function rCandidates() {
  const list = [], seen = new Set();
  const add = (rscript, where) => { if (!seen.has(rscript)) { seen.add(rscript); list.push({where, ...probeR(rscript)}); } };
  const set = cfg().get("r.path"); if (set) add(set, "the setting lop.r.path");
  add("Rscript", "PATH");
  for (const p of rPlaces()) if (exists(p)) add(p, "usual install place");
  return list;
}
const R_ADVICE = {
  darwin: "Install R, for example with Homebrew:  brew install r  (or the installer from https://cran.r-project.org/bin/macosx/).",
  win32: "Install R with the installer from https://cran.r-project.org/bin/windows/base/ (or:  winget install RProject.R ).",
  linux: "Install R with your package manager, for example  sudo apt install r-base  (Debian, Ubuntu) or  sudo dnf install R  (Fedora)."
};
const rAdvice = () => R_ADVICE[process.platform] ?? "Install R from https://cran.r-project.org/.";

// ---------------------------------------------------------------- Python
const venvOf = (context) => path.join(context.globalStorageUri.fsPath, "python-env");
// -> [{python, where, version?, pandas?, …, complete?, error?, auto}] in the order they are tried. auto: the session may use it without being told (a Python you
// named in the setting or LOP's own environment, whatever it has; any other only when it has pandas, matplotlib and numpy)
function pyCandidates(context) {
  const list = [], seen = new Set();
  const add = (python, where, always) => {
    if (seen.has(python)) return; seen.add(python);
    const p = probePython(python);
    if (p.exe) { if (seen.has(p.exe)) return; seen.add(p.exe); }   // the same Python (same prefix) under another name (python3, /opt/homebrew/bin/python3) is listed once
    list.push({where, ...p, auto: !p.error && (always || p.complete)});
  };
  const set = cfg().get("python.path"); if (set) add(pythonOf(set), "the setting lop.python.path", true);
  const own = venvPython(venvOf(context)); if (exists(own)) add(own, "LOP's own environment", true);
  for (const f of vscode.workspace.workspaceFolders ?? []) for (const v of [".venv", "venv", "env"]) { const p = venvPython(path.join(f.uri.fsPath, v)); if (exists(p)) add(p, `${v} of the workspace folder ${path.basename(f.uri.fsPath)}`); }
  for (const c of WIN ? ["python", "py"] : ["python3", "python", "/opt/homebrew/bin/python3", "/usr/local/bin/python3", "/usr/bin/python3"]) add(c, "system");
  return list;
}
const have = (c) => PACKAGES.map((m) => `${m} ${c[m] ? "✓" : "✗"}`).join("  ");
const describe = (c) => c.error ? `${c.python}: ${c.error}` : `${c.python} (${c.where}): Python ${c.version}, ${have(c)}`;

// ---------------------------------------------------------------- the sessions the cells run in
export function createLangs(context, log) {
  let rEngine = null, pyEngine = null, rKey = null, pyKey = null, warned = new Set();
  const trusted = () => vscode.workspace.isTrusted;

  // what the page is told when a notebook opens: {r: {version}|null, py: {version, pandas, matplotlib}|null, why: {r, py}}
  async function state(onWarn = true) {
    const out = {r: null, py: null, why: {}};
    if (!cfg().get("r.enabled")) out.why.r = "R cells are off. Turn on the setting “LOP › R: Enabled” in VS Code, then open the notebook again.";
    else {
      const c = rCandidates().find((x) => !x.error);
      if (c) { out.r = {version: c.version}; if (rKey !== c.rscript) { rEngine?.stopAll(); rEngine = createR({rscript: c.rscript}); rKey = c.rscript; } }
      else { out.why.r = "R was not found. Run “LOP: Check R” from the Command Palette for help."; if (onWarn) warnOnce("r", "LOP: R is switched on, but R was not found.", "Check R", "lop.checkR"); }
    }
    if (!cfg().get("python.enabled")) out.why.py = "Python cells are off. Turn on the setting “LOP › Python: Enabled” in VS Code, then open the notebook again.";
    else {
      const c = pyCandidates(context).find((x) => x.auto);
      if (c) {
        out.py = {version: c.version, pandas: c.pandas, matplotlib: c.matplotlib};
        if (pyKey !== c.python) { pyEngine?.stopAll(); pyEngine = createPy({python: c.python, mplConfig: c.where === "LOP's own environment" ? path.join(venvOf(context), "mplconfig") : undefined}); pyKey = c.python; }
      } else { out.why.py = "No Python environment with pandas, matplotlib and numpy was found. Run “LOP: Set up Python environment” from the Command Palette."; if (onWarn) warnOnce("py", "LOP: Python is switched on, but no suitable Python environment was found.", "Set up Python environment", "lop.setupPython"); }
    }
    return out;
  }
  function warnOnce(id, text, label, command) {
    if (warned.has(id)) return; warned.add(id);
    vscode.window.showWarningMessage(text, label).then((x) => x && vscode.commands.executeCommand(command));
  }

  // one request of the page for the notebook `key` (its file); route: "r" or "py", what: "run" or "restart"
  async function handle(route, what, key, cwd, body) {
    if (!trusted()) return {error: "Running R or Python needs a trusted workspace"};
    const engine = route === "r" ? rEngine : pyEngine;
    if (!engine) return {error: route === "r" ? "R is off or was not found (see the setting lop.r.enabled and the command “LOP: Check R”)" : "Python is off or no environment was found (see the setting lop.python.enabled and the command “LOP: Set up Python environment”)"};
    if (what === "restart") return {stopped: engine.stop(key)};
    return engine.run(key, cwd, {code: String(body.code ?? ""), raw: !!body.raw, want: body.want, name: body.name});
  }
  const stopNotebook = (key) => { rEngine?.stop(key); pyEngine?.stop(key); };
  const dispose = () => { rEngine?.stopAll(); pyEngine?.stopAll(); };

  // ---- commands
  async function checkR() {
    const list = rCandidates(), ok = list.find((c) => !c.error);
    for (const c of list) log(c.error ? `R: ${c.rscript} (${c.where}): ${c.error}` : `R: ${c.rscript} (${c.where}): R ${c.version}`);
    if (!ok) {
      const pick = await vscode.window.showWarningMessage("R was not found on this computer. " + rAdvice(), "Choose Rscript…", "Open the R download page");
      if (pick === "Open the R download page") vscode.env.openExternal(vscode.Uri.parse("https://cran.r-project.org/"));
      if (pick === "Choose Rscript…") {
        const [uri] = (await vscode.window.showOpenDialog({canSelectFiles: true, canSelectFolders: false, openLabel: "Use this Rscript", title: "Choose the Rscript program"})) ?? [];
        if (!uri) return;
        const p = probeR(uri.fsPath);
        if (p.error) return vscode.window.showErrorMessage(`That does not work as Rscript: ${p.error}`);
        await cfg().update("r.path", uri.fsPath, vscode.ConfigurationTarget.Global); await cfg().update("r.enabled", true, vscode.ConfigurationTarget.Global);
        vscode.window.showInformationMessage(`R ${p.version} will be used for R cells. Open the notebook again to use it.`);
      }
      return;
    }
    const on = cfg().get("r.enabled");
    const pick = await vscode.window.showInformationMessage(`R ${ok.version} found: ${ok.rscript}` + (on ? "" : ". R cells are off."), ...(on ? [] : ["Turn on R cells"]));
    if (pick) { await cfg().update("r.enabled", true, vscode.ConfigurationTarget.Global); vscode.window.showInformationMessage("R cells are on. Open the notebook again to use them."); }
  }

  async function useFolderOrPython() {   // "an existing virtual environment or Python": its folder or program
    const [uri] = (await vscode.window.showOpenDialog({canSelectFiles: true, canSelectFolders: true, openLabel: "Use this environment", title: "Choose the folder of a virtual environment, or a Python program"})) ?? [];
    if (!uri) return false;
    const p = probePython(pythonOf(uri.fsPath));
    if (p.error) { vscode.window.showErrorMessage(`That is not a usable Python: ${describe(p)}`); return false; }
    if (!p.complete) {
      const missing = PACKAGES.filter((m) => !p[m]);
      const pick = await vscode.window.showWarningMessage(`This Python has no ${missing.join(", ")}. Data frames and plots need them; the rest works. Use it anyway?`, {modal: true}, "Use it anyway");
      if (!pick) return false;
    }
    await cfg().update("python.path", uri.fsPath, vscode.ConfigurationTarget.Global); await cfg().update("python.enabled", true, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(`Python ${p.version} (${uri.fsPath}) will be used for Python cells. Open the notebook again to use it.`);
    return true;
  }

  async function checkPython() {
    const list = pyCandidates(context);
    for (const c of list) log("Python: " + describe(c));
    const items = list.map((c) => ({
      label: c.error ? `$(error) ${c.python}` : `${c.complete ? "$(check)" : "$(warning)"} ${c.python}`,
      description: c.error ? c.error : `Python ${c.version} · ${c.where}`, detail: c.error ? undefined : have(c), c
    }));
    items.push({label: "$(folder-opened) Choose a virtual environment or Python…", act: "choose"}, {label: "$(add) Set up a new environment…", act: "setup"});
    const pick = await vscode.window.showQuickPick(items, {title: "LOP: Python environments", placeHolder: "Pick one to use for Python cells (pandas, matplotlib and numpy are needed for data frames and plots)"});
    if (!pick) return;
    if (pick.act === "choose") return useFolderOrPython();
    if (pick.act === "setup") return setupPython();
    if (pick.c.error) return vscode.window.showErrorMessage(describe(pick.c));
    await cfg().update("python.path", pick.c.python, vscode.ConfigurationTarget.Global); await cfg().update("python.enabled", true, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(`Python cells will use ${pick.c.python}. Open the notebook again to use it.`);
  }

  async function setupPython() {
    const list = pyCandidates(context), ready = list.find((c) => c.auto && c.complete);
    for (const c of list) log("Python: " + describe(c));
    if (ready) {   // 1. something complete is there already
      const on = cfg().get("python.enabled");
      const pick = await vscode.window.showInformationMessage(`A Python environment with pandas, matplotlib and numpy exists: ${ready.python} (${ready.where}, Python ${ready.version}). Nothing needs to be installed.` + (on ? "" : " Python cells are off."), ...(on ? [] : ["Turn on Python cells"]), "Check other environments…");
      if (pick === "Turn on Python cells") { await cfg().update("python.enabled", true, vscode.ConfigurationTarget.Global); vscode.window.showInformationMessage("Python cells are on. Open the notebook again to use them."); }
      if (pick === "Check other environments…") return checkPython();
      return;
    }
    const base = list.find((c) => !c.error);   // a Python that can make the environment
    const own = venvOf(context);
    const pick = await vscode.window.showQuickPick([
      {label: "$(folder-opened) Use an existing virtual environment or Python…", detail: "Choose its folder (a venv or conda environment) or its Python program. Nothing is installed.", act: "existing"},
      {label: "$(add) Create a new environment", detail: base ? `Makes ${own} with pandas, matplotlib and numpy: about 200 MB of downloads, once. Uses Python ${base.version} (${base.python}). Needs a network connection.` : "No Python 3.9 or newer was found to make it with: install Python first.", act: "create"}
    ], {title: "LOP: Set up Python environment", placeHolder: "No Python environment with pandas, matplotlib and numpy was found on this computer"});
    if (!pick) return;
    if (pick.act === "existing") return useFolderOrPython();
    if (!base) {
      const adv = process.platform === "darwin" ? "brew install python" : process.platform === "win32" ? "the installer from https://www.python.org/downloads/" : "your package manager, for example sudo apt install python3 python3-venv";
      return vscode.window.showErrorMessage(`No Python 3.9 or newer was found. Install it first (${adv}), then run this command again.`);
    }
    const sure = await vscode.window.showInformationMessage(`Create the environment ${own}?\n\nIt downloads pandas, matplotlib and numpy (about 200 MB of disk space) from the Python package index. The Python of your system is not changed.`, {modal: true}, "Create");
    if (sure !== "Create") return;
    const ok = await vscode.window.withProgress({location: vscode.ProgressLocation.Notification, title: "LOP: setting up the Python environment", cancellable: false}, async (progress) => {
      const run = (cmd, args) => new Promise((res) => {
        const ch = spawn(cmd, args, {cwd: os.tmpdir()}); const tell = (d) => String(d).split(/\r?\n/).filter(Boolean).forEach((l) => { log("setup: " + l); progress.report({message: l.slice(0, 80)}); });
        ch.stdout.on("data", tell); ch.stderr.on("data", tell); ch.on("error", (e) => { log("setup: " + e.message); res(1); }); ch.on("exit", res);
      });
      await fs.promises.mkdir(path.dirname(own), {recursive: true});
      if (!exists(venvPython(own))) { progress.report({message: "making the virtual environment"}); if (await run(base.python, ["-m", "venv", own])) return false; }
      progress.report({message: "installing pandas, matplotlib and numpy"});
      return !(await run(venvPython(own), ["-m", "pip", "install", "--upgrade", "--only-binary=:all:", "--disable-pip-version-check", "pip", ...PACKAGES]));
    });
    if (!ok) return vscode.window.showErrorMessage("The environment could not be set up (no network, or no binary packages for this Python version). The details are in the LOP log.", "Show log").then((x) => x && vscode.commands.executeCommand("lop.showOutput"));
    await cfg().update("python.enabled", true, vscode.ConfigurationTarget.Global); await cfg().update("python.path", undefined, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage("The Python environment is ready and Python cells are on. Open the notebook again to use them.");
  }

  return {state, handle, stopNotebook, dispose, checkR, checkPython, setupPython};
}
