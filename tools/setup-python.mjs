// npm run setup:python — makes the Python environment of LOP: a virtual environment in the project folder (.venv-lop) with pandas, matplotlib and numpy.
// Nothing is installed into the system Python. Run it once; run it again to update the packages. Needs a network connection.
import {spawnSync} from "node:child_process";
import {existsSync} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {venvPython as venvPy} from "../pylang.js";

const VENV = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", ".venv-lop"), venvPython = () => venvPy(VENV);

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, {stdio: "inherit", ...opts});
const candidates = process.platform === "win32" ? ["py", "python"] : ["python3", "python"];
let base = null;
for (const c of candidates) {
  const r = spawnSync(c, ["-c", "import sys; print(sys.version_info[0], sys.version_info[1])"], {encoding: "utf8"});
  const [maj, min] = (r.stdout ?? "").trim().split(" ").map(Number);
  if (r.status === 0 && maj === 3 && min >= 9) { base = c; break; }
}
if (!base) { console.error("Python 3.9 or newer was not found on this computer. Install it first (macOS: brew install python)."); process.exit(1); }

if (!existsSync(venvPython())) {
  console.log(`Making the virtual environment ${VENV} …`);
  if (run(base, ["-m", "venv", VENV]).status !== 0) { console.error("The virtual environment could not be made."); process.exit(1); }
}
console.log("Installing pandas, matplotlib and numpy (binary packages only) …");
const r = run(venvPython(), ["-m", "pip", "install", "--upgrade", "--only-binary=:all:", "--disable-pip-version-check", "pip", "pandas", "matplotlib", "numpy"]);
if (r.status !== 0) { console.error("\nThe packages could not be installed (no network, or no binary package for this Python version)."); process.exit(1); }
const v = spawnSync(venvPython(), ["-c", "import sys, pandas, matplotlib, numpy; print('Python', sys.version.split()[0], '· pandas', pandas.__version__, '· matplotlib', matplotlib.__version__, '· numpy', numpy.__version__)"], {encoding: "utf8"});
console.log("\n" + (v.stdout || v.stderr).trim() + "\nReady: start the server with  npm run start:py  (or  node server.js --python)");
