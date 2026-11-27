// Builds the extension: copies the page (index.html and its scripts) and the templates from the project root into media/,
// downloads the newest compatible Observable runtime, standard-library packages and font (the page then needs no CDN for them), and bundles the extension host code.
// Run:  node vscode/build.mjs   (needs `npm install` in the project root first)
import {promises as fs} from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {rolldown} from "rolldown";

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, "..");
const media = path.join(here, "media"), dist = path.join(here, "dist");
await fs.mkdir(media, {recursive: true}); await fs.mkdir(dist, {recursive: true});

for (const f of ["index.html", "editor.js", "datatable.js", "dtcode.js", "exportclient.js"]) await fs.copyFile(path.join(root, f), path.join(media, f));
await fs.rm(path.join(media, "templates"), {recursive: true, force: true});
await fs.cp(path.join(root, "templates"), path.join(media, "templates"), {recursive: true, filter: (s) => !s.endsWith(".html")});   // menu.json, cells/, datasets/, icons/

// ---- third-party files: every build looks up the newest release that is compatible with the page and downloads it (from jsDelivr), so they never go stale.
// "Compatible" = the same major version the runtime was written for (index.html pins the runtime; its standard library names the versions of d3, Plot, …).
// A newer major version is reported, not used: the runtime's helpers (md, mermaid, …) call the libraries the old way. Downloads are kept in .cache/ and reused while a version is still the newest.
const cache = path.join(here, ".cache"), API = "https://data.jsdelivr.com/v1/packages/npm", known = path.join(cache, "resolved.json");
await fs.mkdir(cache, {recursive: true});
let last = {}; try { last = JSON.parse(await fs.readFile(known, "utf8")); } catch {}
const newest = async (name, spec) => {   // the newest release of a package that satisfies an npm range (or tag); the last known answer when jsDelivr cannot be reached
  const key = name + "@" + spec;
  try {
    const r = await fetch(API + "/" + name + "/resolved?specifier=" + encodeURIComponent(spec)); if (!r.ok) throw new Error("HTTP " + r.status);
    const v = (await r.json()).version; if (!v) throw new Error("no version");
    return (last[key] = v);
  } catch (e) {
    if (last[key]) { console.warn("  offline? using " + key + " = " + last[key] + " from the last build (" + e.message + ")"); return last[key]; }
    throw new Error("cannot look up the newest " + key + ": " + e.message);
  }
};
const download = async (pkg, version, file) => {   // -> path in .cache
  const f = path.join(cache, pkg + "@" + version, file);
  if (await fs.stat(f).then((s) => s.size > 0, () => false)) return f;
  const r = await fetch("https://cdn.jsdelivr.net/npm/" + pkg + "@" + version + "/" + file); if (!r.ok) throw Object.assign(new Error(pkg + "@" + version + "/" + file + ": HTTP " + r.status), {status: r.status});
  await fs.mkdir(path.dirname(f), {recursive: true}); await fs.writeFile(f, Buffer.from(await r.arrayBuffer()));
  return f;
};
const put = async (from, to) => { await fs.mkdir(path.dirname(to), {recursive: true}); await fs.copyFile(from, to); };
const html = await fs.readFile(path.join(root, "index.html"), "utf8");
const pinned = (re, what) => re.exec(html)?.[1] ?? (() => { throw new Error("index.html: cannot find the " + what); })();

// the runtime and the inspector's stylesheet
const runtimeVersion = await newest("@observablehq/runtime", "^" + pinned(/runtime@(\d+\.\d+\.\d+)\/dist\/runtime\.js/, "runtime import"));
const inspectorVersion = await newest("@observablehq/inspector", "^" + pinned(/inspector@(\d+)\/dist\/inspector\.css/, "inspector stylesheet"));
await put(await download("@observablehq/runtime", runtimeVersion, "dist/runtime.js"), path.join(media, "runtime.js"));
await put(await download("@observablehq/inspector", inspectorVersion, "dist/inspector.css"), path.join(media, "inspector.css"));
const held = [], versions = {runtime: runtimeVersion, inspector: inspectorVersion};

// the standard library's packages (d3, Plot, Inputs, htl, KaTeX, …): the runtime loads them from a CDN by default; the extension ships them so notebooks work offline.
// The runtime's source says which packages (and main files) it asks for; EXTRA lists the files a package needs besides its main file.
// Not included: DuckDB and the "+esm" builds (tens of MB of WebAssembly) — they stay on the CDN.
const KATEX_FONTS = ["AMS-Regular", "Caligraphic-Bold", "Caligraphic-Regular", "Fraktur-Bold", "Fraktur-Regular", "Main-Bold", "Main-BoldItalic", "Main-Italic", "Main-Regular", "Math-BoldItalic", "Math-Italic",
  "SansSerif-Bold", "SansSerif-Italic", "SansSerif-Regular", "Script-Regular", "Size1-Regular", "Size2-Regular", "Size3-Regular", "Size4-Regular", "Typewriter-Regular"].map((f) => "dist/fonts/KaTeX_" + f + ".woff2");
const EXTRA = {
  "@observablehq/katex": ["dist/katex.min.css", ...KATEX_FONTS],
  "sql.js": ["dist/sql-wasm.wasm"],
  "leaflet": ["dist/leaflet.css", ...["layers", "layers-2x", "marker-icon", "marker-icon-2x", "marker-shadow"].map((i) => "dist/images/" + i + ".png")]
};
const runtimeSource = await fs.readFile(path.join(media, "runtime.js"), "utf8");
const asked = [...runtimeSource.matchAll(/\bCe\("([^"]+)","(\d+\.\d+\.\d+[^"]*)","([^"]+)"\)/g)].map((m) => ({name: m[1], asks: m[2], main: m[3]})).filter((l) => l.main !== "+esm");
if (asked.length < 15) throw new Error("runtime.js: found only " + asked.length + " library entries; the runtime changed shape, build.mjs needs an update");
await fs.rm(path.join(media, "lib"), {recursive: true, force: true});
const index = [];
for (const {name, asks, main} of asked) {
  const files = [main, ...(EXTRA[name] ?? [])];
  let version = await newest(name, "^" + asks);
  try { for (const f of files) await download(name, version, f); }
  catch (e) { // a file that the newer release no longer has: keep the version the runtime asks for
    if (e.status !== 404 || version === asks) throw e;
    console.warn("  " + name + "@" + version + " lacks " + e.message.split(":")[0].split("/").slice(1).join("/") + "; using " + asks); version = asks;
    for (const f of files) await download(name, version, f);
  }
  for (const f of files) await put(path.join(cache, name + "@" + version, f), path.join(media, "lib", name + "@" + version, f));
  index.push({name, version, asks, main, files});
  versions[name] = version;
  const latest = await newest(name, "latest");
  if (latest !== version) held.push(name + " " + version + " (newest: " + latest + ")");
}
await fs.writeFile(path.join(media, "lib", "index.json"), JSON.stringify(index));

// the page's font (Poppins): Google's stylesheet names the font files; they are kept next to a stylesheet of our own
{
  const css = path.join(cache, "poppins.css");
  try {
    const r = await fetch("https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap", {headers: {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"}});
    if (!r.ok) throw new Error("HTTP " + r.status);
    const blocks = [];
    for (const m of (await r.text()).matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)) {
      if (m[1] !== "latin" && m[1] !== "latin-ext") continue;                                  // the page is Latin script; other subsets would only add weight
      const url = /url\((https:[^)]+)\)/.exec(m[2])[1], file = m[1] + "-" + (/\/(\w+)\.woff2$/.exec(url)?.[1] ?? blocks.length) + ".woff2", f = path.join(cache, "fonts", file);
      if (!(await fs.stat(f).then((s) => s.size > 0, () => false))) { const d = await fetch(url); if (!d.ok) throw new Error(url + ": HTTP " + d.status); await fs.mkdir(path.dirname(f), {recursive: true}); await fs.writeFile(f, Buffer.from(await d.arrayBuffer())); }
      blocks.push(m[2].replace(url, "./" + file));
    }
    if (blocks.length < 10) throw new Error("the stylesheet has an unexpected shape");
    await fs.writeFile(css, blocks.join("\n"));
  } catch (e) {
    if (!(await fs.stat(css).then(() => true, () => false))) throw new Error("Google Fonts: " + e.message);
    console.warn("  offline? using the Poppins files from the last build (" + e.message + ")");
  }
  await fs.rm(path.join(media, "fonts"), {recursive: true, force: true});
  await put(css, path.join(media, "fonts", "poppins.css"));
  for (const file of (await fs.readFile(css, "utf8")).matchAll(/\.\/([\w.-]+\.woff2)/g)) await put(path.join(cache, "fonts", file[1]), path.join(media, "fonts", file[1]));
}
await fs.writeFile(known, JSON.stringify(last, null, 1));
await fs.writeFile(path.join(media, "versions.json"), JSON.stringify(versions, null, 1));
console.log("third-party files: runtime " + runtimeVersion + ", " + index.length + " libraries (media/versions.json)");
if (held.length) console.log("newer major versions not used (the runtime's helpers expect the old API):\n  " + held.join("\n  "));

const bundle = await rolldown({input: path.join(here, "src/extension.js"), platform: "node", external: ["vscode"], logLevel: "warn"});
await bundle.write({file: path.join(dist, "extension.cjs"), format: "cjs", sourcemap: false});
await bundle.close();
console.log("built vscode/dist/extension.cjs and vscode/media");
