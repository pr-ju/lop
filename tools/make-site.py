#!/usr/bin/env python3
"""Makes the project site (GitHub Pages with the Just the Docs theme, published from docs/) out of README.md.

The README is split into pages: everything above "## Contents" (and the contents list itself) becomes the home page docs/index.md,
and every chapter "## N. Title" (and "## License") becomes a page of its own, which the theme lists in its sidebar. The text exists only
once: change the README, run tools/make-site.sh, commit docs/. The pages are made again every time; docs/_config.yml is written by hand."""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
REPO = "https://github.com/pr-ju/lop/blob/main"
MARK = "<!-- A page made from README.md by tools/make-site.sh: change the README, not this file. -->"

lines = open(os.path.join(ROOT, "README.md"), encoding="utf-8").read().split("\n")

# ---- 1. cut into parts: the home page and the chapters (a heading inside a code block is not a heading)
fence = False
parts = []   # [title, lines]
for l in lines:
    if re.match(r"\s*```", l): fence = not fence
    m = None if fence else re.match(r"## (.+?)\s*$", l)
    if m and (m.group(1) == "License" or re.match(r"\d+\. ", m.group(1))):
        parts.append([m.group(1), [l]])
    elif parts: parts[-1][1].append(l)
    else:
        if not parts: parts.append(["Home", []])
        parts[0][1].append(l)

def slugify(title):
    t = re.sub(r"<[^>]+>", "", title)
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", t)
    t = re.sub(r"[`*]", "", t).strip().lower()
    return re.sub(r"[^\w\- ]", "", t).replace(" ", "-")

def page_name(title):
    if title == "Home": return "index"
    return slugify(re.sub(r"^\d+\.\s*", "", title))

# ---- 2. the ids of the headings: on GitHub (one README, numbered over all of it) and on the site (per page), and where each one went
def headings(text_lines):
    fence = False
    for i, l in enumerate(text_lines):
        if re.match(r"\s*```", l): fence = not fence
        m = None if fence else re.match(r"(#{1,6}) (.+?)\s*#*\s*$", l)
        if m: yield i, len(m.group(1)), m.group(2)

def with_numbers(slugs):
    seen, out = {}, []
    for s in slugs:
        n = seen.get(s, 0); seen[s] = n + 1
        out.append(s if n == 0 else f"{s}-{n}")
    return out

gh_ids = with_numbers([slugify(t) for _, _, t in headings(lines)])
target = {}   # id on GitHub -> (page, id on the site or None for the top of a page)
gh = iter(gh_ids)
for title, body in parts:
    page = page_name(title)
    site_ids = with_numbers([slugify(t) for _, lv, t in headings(body)])
    for (i, lv, t), sid in zip(headings(body), site_ids):
        g = next(gh)
        top = lv == 2 and i == 0 and title != "Home"
        target[g] = (page, None if top else sid)

def fix_links(text, page):
    def one(m):
        g = m.group(2)
        if g not in target:
            print(f"  link to #{g} has no target", file=sys.stderr); return m.group(0)
        p, sid = target[g]
        base = "" if (p == page and sid) else ("./" if p == "index" else p + ".html")
        return f"{m.group(1)}({base}{'#' + sid if sid else ''})"
    return re.sub(r"(\[[^\]]*\])\(#([^)]+)\)", one, text)

def convert(body, title, page, order):
    out, fence = [], False
    for l in body:
        if re.match(r"\s*```", l): fence = not fence
        if not fence:
            if title != "Home" and l == "## " + title: l = "# " + title
            elif title != "Home":
                m = re.match(r"(#{3,6}) ", l)
                if m: l = l[1:]   # one level up: the chapter heading became the h1
            elif re.match(r"### ", l): l = l[1:]
            l = l.replace('src="docs/screenshots/', 'src="screenshots/')
            if '<source media="(prefers-color-scheme: dark)"' in l: continue   # the site theme is always light: only the light logo
            l = l.replace("](LICENSE)", f"]({REPO}/LICENSE)").replace("](NOTICE)", f"]({REPO}/NOTICE)")
            l = l.replace("](THIRD-PARTY-NOTICES)", f"]({REPO}/THIRD-PARTY-NOTICES)").replace("](vscode/README.md", f"]({REPO}/vscode/README.md")
        out.append(l)
    text = fix_links("\n".join(out), page).strip("\n")
    if title != "Home":
        toc = '# \\1\n{: .no_toc }\n\n<details open markdown="block">\n  <summary>On this page</summary>\n  {: .text-delta }\n1. TOC\n{:toc}\n</details>'
        text = re.sub(r"^# (.+)$", toc, text, count=1, flags=re.M)
        front = f'---\ntitle: "{title}"\nnav_order: {order}\n---\n'
    else:
        front = '---\ntitle: "Intro and Features"\nnav_order: 1\npermalink: /\n---\n'
    return front + MARK + "\n\n" + text + "\n"

# ---- 3. write: old generated pages go first
for f in os.listdir(DOCS):
    p = os.path.join(DOCS, f)
    if f.endswith(".md") and MARK in open(p, encoding="utf-8").read(): os.remove(p)
os.makedirs(os.path.join(DOCS, "assets"), exist_ok=True)
for logo in ("logo-light.png", "logo-dark.png"):
    open(os.path.join(DOCS, "assets", logo), "wb").write(open(os.path.join(ROOT, "assets", logo), "rb").read())
for n, (title, body) in enumerate(parts):
    page = page_name(title)
    open(os.path.join(DOCS, page + ".md"), "w", encoding="utf-8").write(convert(body, title, page, n + 1))
print(f"docs/: {len(parts)} pages made from README.md")
