// Starts a real VS Code (an isolated profile, no other extensions) with this extension and runs test/suite.cjs inside it.
// VSCODE_EXE=/path/to/Code overrides the installed VS Code; without one on this machine the test downloads a copy.
import {runTests} from "@vscode/test-electron";
import {promises as fs} from "node:fs";
import os from "node:os";
import path from "node:path";
import {fileURLToPath} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url)), ext = path.resolve(here, "..");
const mac = "/Applications/Visual Studio Code.app/Contents/MacOS/Code";
const exe = process.env.VSCODE_EXE || (await fs.stat(mac).then(() => mac, () => undefined));
const tmp = await fs.mkdtemp(path.join(os.tmpdir(), "obs-vscode-test-"));
const workspace = path.join(tmp, "ws");
await fs.mkdir(workspace, {recursive: true});
try {
  await runTests({
    vscodeExecutablePath: exe, extensionDevelopmentPath: ext, extensionTestsPath: path.join(here, "suite.cjs"),
    launchArgs: [workspace, "--user-data-dir", path.join(tmp, "user"), "--extensions-dir", path.join(tmp, "ext"), "--disable-extensions", "--disable-workspace-trust", "--skip-welcome", "--skip-release-notes", "--use-mock-keychain", "--password-store=basic"],
    extensionTestsEnv: {OBS_LOCAL_TEST: "1", OBS_TEST_WORKSPACE: workspace}
  });
  console.log("extension tests passed");
} catch (e) { console.error("extension tests failed:", e.message); process.exitCode = 1; }
finally { await fs.rm(tmp, {recursive: true, force: true}); }
