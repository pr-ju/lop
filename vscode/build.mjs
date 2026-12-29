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

for (const f of ["index.html", "editor.js", "datatable.js", "dtcode.js", "exportclient.js", "exportprint.js", "refs.js", "latex.js", "lop-marks.js", "lop-data.js"]) await fs.copyFile(path.join(root, f), path.join(media, f));
await fs.rm(path.join(media, "templates"), {recursive: true, force: true});
await fs.cp(path.join(root, "templates"), path.join(media, "templates"), {recursive: true, filter: (s) => !s.endsWith(".html") || s.endsWith(".onb.html")});   // menu.json, cells/, datasets/, icons/, info/ (the info notebooks)

// Course material to ship inside the extension (the students then get the Course button without a courses folder of their own): the folder named in LOP_COURSES, or else vscode/courses.
// It has the same layout as a courses folder (<course>/course.md and <course>/material/). Both places are git-ignored, so the material never reaches the repository.
await fs.rm(path.join(media, "courses"), {recursive: true, force: true});
const coursesSrc = process.env.LOP_COURSES ? path.resolve(process.env.LOP_COURSES) : path.join(here, "courses");
if (await fs.stat(coursesSrc).then((x) => x.isDirectory(), () => false)) {
  await fs.cp(coursesSrc, path.join(media, "courses"), {recursive: true, filter: (f) => !path.basename(f).startsWith(".")});
  console.log(`course material from ${coursesSrc} is part of the extension`);
} else if (process.env.LOP_COURSES) throw new Error(`LOP_COURSES: ${coursesSrc} is not a folder`);

import {buildLibs} from "../tools/libs.mjs";
// the third-party files (runtime, inspector stylesheet, standard-library packages, font) are downloaded by tools/libs.mjs, which the Electron app uses too
await buildLibs({root, media, cache: path.join(here, ".cache")});

const bundle = await rolldown({input: path.join(here, "src/extension.js"), platform: "node", external: ["vscode"], logLevel: "warn"});
await bundle.write({file: path.join(dist, "extension.cjs"), format: "cjs", sourcemap: false});
await bundle.close();
console.log("built vscode/dist/extension.cjs and vscode/media");
