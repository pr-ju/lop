# How to build and install the VS Code extension

**You need:** Node.js, VS Code, and internet access for the first build. **Every build** looks up the newest release of the Observable runtime, of the standard library's packages (d3, Plot, KaTeX, Mermaid, …, about 8 MB) and of the Poppins font, downloads what is new into `vscode/.cache`, and bundles it. The installed extension then works offline. Without a connection the build reuses the last download.

"Newest" means the newest release with the same major version the runtime was written for (for example Mermaid 9.x, not 12.x), because the runtime's helpers call the libraries the old way. The build prints the newer major versions it did not use, and `vscode/media/versions.json` lists what went into the package.

## 1. Build the package

```sh
cd lop                   # the repository folder
npm install              # project dependencies (rolldown, notebook-kit)
cd vscode
npm run package          # builds, then creates lop-0.2.0.vsix
```

`npm run package` does two things:
- It builds the extension into `vscode/dist/` and `vscode/media/`.
- It packs them into `vscode/lop-0.2.0.vsix` with `vsce`. `npx` fetches `vsce` automatically.

### Building a course into the extension

If you teach with LOP, you can put the material of your course (slides, exercises, notebooks, links; see the chapter *Course Material* of the main README) into the `.vsix` file. Your students then get the **Course** button without a courses folder of their own, and they do not see where the files are stored. Name your courses folder when you build:

```sh
LOP_COURSES=~/teaching/courses npm run package
```

- **The folder** has one subfolder per course, each with a `course.md` and a `material/` folder.
- **Without the variable,** the build uses `vscode/courses/` if it exists, and builds no course in otherwise.
- **A new version of the course** is a new build: change your folder, run the command again and send the new `.vsix` file to your students.
- **Check what went in** with `unzip -l lop-0.2.0.vsix | grep courses`.
- **Git** never sees the material: every folder named `courses/` and every `.vsix` file is git-ignored.

## 2. Install it

**Option A, in VS Code:**
1. Open the Extensions view.
2. Click the **…** menu at the top right.
3. Choose **Install from VSIX…**.
4. Pick `vscode/lop-0.2.0.vsix`.
5. Reload the window if VS Code asks you to.

**Option B, from the terminal:**
```sh
"/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code" \
  --install-extension lop-0.2.0.vsix
```

## 3. Use it

- Double-click a `*.onb.html` or `*.onb` file. The extension is the default editor for both.
- To see the raw file, use **Reopen Editor With… → Text Editor**.
- Or run **Create: New LOP Notebook** from the Command Palette (⇧⌘P), File ▸ New File…, or right-click a folder in the Explorer. It creates `Untitled-1.onb.html` there and opens it.
- If you want to be asked every time instead, change `"priority": "default"` to `"option"` in `package.json` and rebuild.
- Put data files and local `.js` modules in `files/` or next to the notebook. The setting `lop.filesFolder` changes that folder.

## 4. Update after changes

Re-run `npm run package`, then install the new `.vsix` the same way. VS Code replaces the old version, so reload the window afterwards. If you bump the version in `package.json`, the file name changes too.

## 5. Check or remove

- **Test:** `npm test` in `vscode/`. It builds, then runs the 8 checks in a temporary VS Code that doesn't touch your own profile.
- **Log:** the command **LOP: Show Log** opens the extension's output.
- **Uninstall:** Extensions → *LOP: Local Observable Plot* → Uninstall. If you still have the older version (it was called *Observable Notebooks (obs-local)*), uninstall that one too: both would try to be the default editor for `*.onb.html`. Its setting `obsLocal.filesFolder` is now `lop.filesFolder`.

## 6. Without installing (for development)

Open the `vscode/` folder in VS Code and press **F5**. That starts a second VS Code window with the extension loaded. Run `npm run build` after each change.
