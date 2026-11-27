// Takes screenshots of the real VS Code window with a notebook open (light and dark theme), through VS Code's debugging port.
// The extension test suite (suite.cjs, with OBS_SHOTS set) tells this script when a view is ready by writing <dir>/<name>.ready.
//   node test/shots.mjs <output folder>
import {runTests} from "@vscode/test-electron";
import {promises as fs} from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), ext = path.resolve(here, "..");
const out = path.resolve(process.argv[2] ?? "shots"); await fs.mkdir(out, {recursive: true});
const mac = "/Applications/Visual Studio Code.app/Contents/MacOS/Code";
const exe = process.env.VSCODE_EXE || (await fs.stat(mac).then(() => mac, () => undefined));
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "obs-vscode-shots-")), workspace = path.join(tmp, "ws"), port = 9339;
await fs.mkdir(workspace, {recursive: true});

async function shot(file) {
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page = targets.find((t) => t.type === "page" && /workbench/.test(t.url)) ?? targets.find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  const data = await new Promise((ok) => { ws.onmessage = (m) => ok(JSON.parse(m.data).result.data); ws.send(JSON.stringify({id: 1, method: "Page.captureScreenshot", params: {format: "png"}})); });
  ws.close(); await fs.writeFile(file, Buffer.from(data, "base64"));
}
const watcher = (async () => {
  const done = new Set();
  for (let i = 0; i < 600; i++) {
    for (const f of await fs.readdir(workspace).catch(() => [])) {
      const m = /^(.+)\.ready$/.exec(f); if (!m || done.has(m[1])) continue;
      done.add(m[1]); await new Promise((r) => setTimeout(r, 1500));   // let the page settle
      await shot(path.join(out, m[1] + ".png")); console.log("screenshot", m[1]); await fs.writeFile(path.join(workspace, m[1] + ".done"), "");
    }
    await new Promise((r) => setTimeout(r, 300));
  }
})();
try {
  await runTests({
    vscodeExecutablePath: exe, extensionDevelopmentPath: ext, extensionTestsPath: path.join(here, "suite.cjs"),
    launchArgs: [workspace, "--user-data-dir", path.join(tmp, "user"), "--extensions-dir", path.join(tmp, "ext"), "--disable-extensions", "--disable-workspace-trust", "--skip-welcome", "--skip-release-notes", "--use-mock-keychain", "--password-store=basic", `--remote-debugging-port=${port}`, "--window-size=1500,1000"],
    extensionTestsEnv: {OBS_LOCAL_TEST: "1", OBS_TEST_WORKSPACE: workspace, OBS_SHOTS: "1"}
  });
} finally { await fs.rm(tmp, {recursive: true, force: true}); process.exit(0); }
