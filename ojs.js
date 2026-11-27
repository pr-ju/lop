// Converts a classic Observable (OJS) cell, e.g. `name = expr`, into new-syntax JavaScript that Notebook Kit's transpile() accepts.
// Uses V8's own parser (vm.Script) to tell object literals from blocks, so there is no extra dependency.
import vm from "node:vm";

const LEAD = /^(?:\s+|\/\/[^\n]*(?:\n|$)|\/\*[\s\S]*?\*\/)*/;
const parses = (code) => { try { new vm.Script(code); return true; } catch { return false; } };

export function ojsToModern(src) {
  const bare = src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "");
  if (/(^|[^\w$.])(viewof|mutable)\s+[A-Za-z_$]/.test(bare))
    throw new Error("Classic `viewof` / `mutable` cells aren't supported yet. Rewrite as `const x = view(Inputs.…)` / `const x = Mutable(…)` in a JavaScript cell.");
  const lead = LEAD.exec(src)[0], rest = src.slice(lead.length);
  if (/^import\b[^;]*\bfrom\s*["']@/.test(rest))
    throw new Error("Importing from other Observable notebooks isn't supported. Use an npm: import instead.");

  // function / class declarations: keep as-is, and show them like classic notebooks do
  const decl = /^(?:async\s+)?(?:function\*?|class)\s+([A-Za-z_$][\w$]*)/.exec(rest);
  if (decl) return `${src.replace(/\s+$/, "")}\ndisplay(${decl[1]});`;

  // named cell:  name = expression   ->   const name = expression; display(await name)
  const named = /^([A-Za-z_$][\w$]*)\s*=(?![=>])/.exec(rest);
  if (named) {
    const name = named[1], expr = rest.slice(named[0].length);
    const e = expr.trim();
    const isExpr = parses(`(async()=>(${e}\n))`);
    const value = isExpr ? expr : e.startsWith("{") && parses(`(async()=>${e}\n)`) ? ` (async () => ${e}\n)()` : expr; // `{ … return x }` blocks
    return `${lead}const ${name} =${value.replace(/\s+$/, "")}\n;display(await ${name});`;
  }

  // anonymous cell: an object literal must be parenthesised, a { … } block becomes an IIFE
  const t = rest.trim();
  if (t.startsWith("{") && !parses(`(async()=>(${t}\n))`) && parses(`(async()=>${t}\n)`)) return `${lead}(async () => ${t}\n)()`;
  if (t.startsWith("{")) return `${lead}(${t}\n)`;
  return src;
}

// Classic semantics: a cell defines at most ONE variable whose value is the cell's expression.
// Returns {name, expression}; name is null for anonymous cells. The server transpiles `expression` as an expression cell.
export function ojsToExpression(src) {
  const bare = src.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, "");
  if (/(^|[^\w$.])(viewof|mutable)\s+[A-Za-z_$]/.test(bare))
    throw new Error("Classic `viewof` / `mutable` cells aren't supported yet. Rewrite as `const x = view(Inputs.…)` / `const x = Mutable(…)` in a JavaScript cell.");
  const lead = LEAD.exec(src)[0], rest = src.slice(lead.length);
  if (/^import\b[^;]*\bfrom\s*["']@/.test(rest))
    throw new Error("Importing from other Observable notebooks isn't supported. Use an npm: import instead.");

  const decl = /^(?:async\s+)?(?:function\*?|class)\s+([A-Za-z_$][\w$]*)/.exec(rest); // function foo() {} / class Foo {}
  if (decl) return {name: decl[1], expression: `(0, (\n${src}\n))`}; // (0, …) keeps it an expression whose value is the function/class

  const named = /^([A-Za-z_$][\w$]*)\s*=(?![=>])/.exec(rest); // name = expression
  if (named) {
    const e = rest.slice(named[0].length), t = e.trim();
    const block = !parses(`(async()=>(${e}\n))`) && t.startsWith("{") && parses(`(async()=>${t}\n)`); // name = { … return x }
    const bareFn = /^(?:async\s+)?(?:function|class)\b/.test(t);
    return {name: named[1], expression: block ? `(async () => ${t}\n)()` : bareFn ? `(0, (${e}\n))` : `(${e}\n)`};
  }

  const t = rest.trim(); // anonymous cell
  if (t.startsWith("{") && !parses(`(async()=>(${t}\n))`) && parses(`(async()=>${t}\n)`)) return {name: null, expression: `${lead}(async () => ${t}\n)()`};
  if (t.startsWith("{")) return {name: null, expression: `${lead}(${t}\n)`};
  return {name: null, expression: src};
}
