// The content file of a course (courses/<course>/course.md): a title, then one "## " heading per lecture, and under it lines "key: value".
//   # InfoVis 2026
//   ## 1. Introduction
//   notes: Data types and the visualization pipeline
//   slides: 01-introduction.pdf
//   video: https://example.org/lecture-01
//   exercise: [Exercise 1](ex1.pdf)
// A value is a file name, a web address or a notebook, with an optional label as a Markdown link: [label](target). A key can be repeated.
// parseCourse(text) -> {title, intro: [line], lectures: [{title, notes: [line], entries: [{key, label, target}]}]}; what the targets point to is worked out by core.js.
export function parseCourse(text) {
  let title = "";
  const intro = [], lectures = []; let cur = null;
  for (const raw of String(text).replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    let m;
    if (!line || line.startsWith("<!--")) continue;
    if ((m = /^##\s+(.+)$/.exec(line))) { cur = {title: m[1].trim(), notes: [], entries: []}; lectures.push(cur); continue; }
    if (!lectures.length && !title && (m = /^#\s+(.+)$/.exec(line))) { title = m[1].trim(); continue; }
    m = /^(?:[-*]\s+)?([A-Za-z][\w-]*):[ \t]*(.*)$/.exec(line);
    if (m && m[2].startsWith("//")) m = null;   // "https://…" on a line of its own is text, not a key
    if (!cur) { intro.push(line.replace(/^[-*]\s+/, "")); continue; }
    if (!m) { cur.notes.push(line.replace(/^[-*]\s+/, "")); continue; }
    const key = m[1].toLowerCase(), value = m[2].trim();
    if (!value) continue;
    if (key === "notes" || key === "note") { cur.notes.push(value); continue; }
    const l = /^\[([^\]]*)\]\(\s*([^)]+?)\s*\)$/.exec(value);
    cur.entries.push({key, label: l ? l[1].trim() : "", target: l ? l[2] : value});
  }
  return {title, intro, lectures};
}
