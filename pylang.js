// Python support (node server.js --python): the driver script of the Python process; the process handling is in session.js.
// The web app runs Python in the virtual environment of the project (.venv-lop, made by `npm run setup:python`); the VS Code extension finds or makes one itself.
import {spawnSync} from "node:child_process";
import {existsSync, statSync} from "node:fs";
import os from "node:os";
import path from "node:path";
import {createSession} from "./session.js";

export const venvPython = (venv) => path.join(venv, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
// a path that names a virtual environment (its folder) or a Python (the program) -> the program
export const pythonOf = (p) => { try { return statSync(p).isDirectory() ? venvPython(p) : p; } catch { return p; } };

const DRIVER = String.raw`
import sys, os, io, re, ast, json, csv, math, datetime, decimal, textwrap, traceback, linecache, warnings

nonce = sys.argv[1]
proto = os.fdopen(os.dup(0), "r", encoding="utf-8")   # the requests; the code of a cell must not read them (its stdin is empty)
sys.path.insert(0, os.getcwd())                       # modules next to the notebook can be imported
warnings.simplefilter("default")
G = {"__name__": "__main__", "__builtins__": __builtins__}

class LopError(Exception): pass

def _is_df(x): return hasattr(x, "columns") and hasattr(x, "to_dict") and hasattr(x, "iloc")
def _is_series(x): return hasattr(x, "to_frame") and hasattr(x, "iloc") and not _is_df(x)

# one value as something JSON can hold: numpy and pandas values, dates, NaN -> null
def _clean(v):
    if v is None or isinstance(v, (bool, str)): return v
    if isinstance(v, int): return v
    if isinstance(v, float): return v if math.isfinite(v) else None
    if isinstance(v, decimal.Decimal): return float(v) if v.is_finite() else None
    if isinstance(v, (datetime.datetime, datetime.date, datetime.time)): return v.isoformat()
    if isinstance(v, dict): return {str(k): _clean(x) for k, x in v.items()}
    if isinstance(v, (list, tuple, set, frozenset)): return [_clean(x) for x in v]
    if _is_df(v):
        cols, rows = _rows(v)
        return [dict(zip(cols, r)) for r in rows]
    if _is_series(v): return [_clean(x) for x in v.tolist()]
    if hasattr(v, "tolist"): return _clean(v.tolist())     # numpy arrays and scalars
    if hasattr(v, "isoformat"): return v.isoformat()       # pandas Timestamp
    if hasattr(v, "item"): return _clean(v.item())
    if v is getattr(sys.modules.get("pandas"), "NaT", object()) or v is getattr(sys.modules.get("pandas"), "NA", object()): return None
    return str(v)

# a value as a table: (column names, rows)
def _rows(x):
    if _is_series(x): x = x.to_frame(name=x.name if x.name is not None else "value")
    if _is_df(x):
        idx = x.index
        if getattr(idx, "name", None) is not None or getattr(idx, "nlevels", 1) > 1: x = x.reset_index()   # a named index (a groupby result) is data too
        cols = [str(c) for c in x.columns]
        obj = x.astype(object)
        rows = [[_clean(None if (v is None or (not isinstance(v, (str, bytes, list, dict, tuple)) and _isna(v))) else v) for v in r] for r in obj.values.tolist()]
        return cols, rows
    if hasattr(x, "tolist") and not isinstance(x, (list, tuple)): x = x.tolist()
    if isinstance(x, dict):
        vals = list(x.values())
        if vals and all(isinstance(v, (list, tuple)) or hasattr(v, "tolist") for v in vals):
            cols = [str(k) for k in x.keys()]; data = [_clean(v) for v in vals]
            n = max(len(c) for c in data)
            return cols, [[c[i] if i < len(c) else None for c in data] for i in range(n)]
        return ["key", "value"], [[str(k), _clean(v)] for k, v in x.items()]
    if isinstance(x, (list, tuple)):
        if x and all(isinstance(r, dict) for r in x):
            cols = []
            for r in x:
                for k in r:
                    if str(k) not in cols: cols.append(str(k))
            return cols, [[_clean({str(k): val for k, val in r.items()}.get(c)) for c in cols] for r in x]
        if x and all(isinstance(r, (list, tuple)) for r in x):
            n = max(len(r) for r in x)
            return [str(i) for i in range(n)], [[_clean(r[i]) if i < len(r) else None for i in range(n)] for r in x]
        return ["value"], [[_clean(v)] for v in x]
    raise LopError("this value (a " + type(x).__name__ + ") is not a table: make a pandas DataFrame, a list of dicts or a dict of lists of it")

def _isna(v):
    try:
        r = v != v
        if isinstance(r, bool) and r: return True          # NaN
    except Exception: pass
    pd = sys.modules.get("pandas")
    if pd is not None:
        try: return bool(pd.isna(v))
        except Exception: return False
    return False

# Py.table("name"): a value as a finished table {columns, rows, stub (how many of the first columns label the rows), p (the columns with p-values), note}
def _tab(columns, rows, stub=0, note=""):
    cols = [str(c) for c in columns]
    p = [i for i, c in enumerate(cols) if re.match(r"(pr\(|pr>|pr\(>|p[ ._>|-]*(val|adj|unc|corr)|p$|p>\|)", c.strip(), re.I)]
    return {"columns": cols, "rows": [[_clean(v.item() if hasattr(v, "item") else v) for v in r] for r in rows], "stub": stub, "p": p, "note": note}

def _label(c): return " ".join(str(k) for k in c if str(k) != "") if isinstance(c, tuple) else str(c)

def _frame(df, note=""):
    idx = df.index
    pd = sys.modules.get("pandas")
    plain = idx.nlevels == 1 and idx.name is None and pd is not None and isinstance(idx, pd.RangeIndex)
    cols = [_label(c) for c in df.columns]
    values = df.astype(object).where(df.notna(), None).values.tolist()
    if plain: return _tab(cols, values, 0, note)
    names = ["" if n is None else str(n) for n in idx.names]
    keys = [list(k) if idx.nlevels > 1 else [k] for k in idx.tolist()]
    return _tab(names + cols, [k + r for k, r in zip(keys, values)], idx.nlevels, note)

def _table(x):
    if _is_series(x): return _frame(x.to_frame(name=x.name if x.name is not None else "value"))
    if _is_df(x): return _frame(x)
    if all(hasattr(x, a) for a in ("params", "bse", "pvalues", "conf_int")):   # a fitted statsmodels model
        names = list(getattr(x.model, "exog_names", [])) or [str(i) for i in range(len(x.params))]
        ci = x.conf_int(); ci = ci.values.tolist() if hasattr(ci, "values") else ci.tolist()
        stat = "t" if getattr(x, "use_t", True) else "z"
        rows = [[n, a, b, c, d, lo, hi] for n, a, b, c, d, (lo, hi) in zip(names, list(x.params), list(x.bse), list(x.tvalues), list(x.pvalues), ci)]
        note = "n = %d" % x.nobs
        for label, attr in (("R\u00b2", "rsquared"), ("adjusted R\u00b2", "rsquared_adj"), ("pseudo R\u00b2", "prsquared"), ("AIC", "aic")):
            v = getattr(x, attr, None)
            if v is not None: note += ", %s = %.4g" % (label, v)
        return _tab(["Term", "Estimate", "Std. error", stat, "p-value", "CI low", "CI high"], rows, 1, note)
    if hasattr(x, "statistic") and hasattr(x, "pvalue"):   # a SciPy test result
        cols, row = ["statistic"], [x.statistic]
        df = getattr(x, "df", getattr(x, "dof", None))
        if df is not None: cols.append("df"); row.append(df)
        return _tab(cols + ["p-value"], [row + [x.pvalue]], 0, type(x).__name__.replace("Result", " result"))
    if getattr(x, "ndim", None) in (1, 2) and hasattr(x, "tolist"):   # a NumPy array
        v = x.tolist()
        if x.ndim == 1: return _tab(["value"], [[i] for i in v])
        return _tab(range(x.shape[1]), v)
    cols, rows = _rows(x)
    return _tab(cols, rows, 1 if isinstance(x, dict) and cols == ["key", "value"] else 0)

def _emit(kind, name):
    if name not in G: raise LopError("there is no variable " + repr(name) + " (run the cell that makes it first)")
    x = G[name]
    if kind == "table":
        sys.stdout.write(json.dumps(_table(x), ensure_ascii=False, allow_nan=False))
    elif kind == "json":
        sys.stdout.write(json.dumps(_clean(x), ensure_ascii=False, allow_nan=False))
    else:
        cols, rows = _rows(x)
        w = csv.writer(sys.stdout, delimiter="," if kind == "csv" else "\t", lineterminator="\n")
        w.writerow(cols)
        for r in rows: w.writerow(["" if v is None else ("true" if v is True else "false" if v is False else v) for v in r])

G["_lop_emit"] = _emit
G["_lop_last"] = None

def _plots(dirname):
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None: return
    n = 0
    for num in plt.get_fignums():
        fig = plt.figure(num)
        if not fig.axes: continue                           # an empty figure is not a plot
        n += 1
        fig.savefig(os.path.join(dirname, "plot-%03d.svg" % n), format="svg", bbox_inches="tight")
    plt.close("all")

def _show_value(v):
    mod = type(v).__module__ or ""
    if mod.startswith("matplotlib"): return                 # plt.plot(...) at the end: the figure is shown, not the list of lines
    if isinstance(v, (list, tuple)) and v and all((type(i).__module__ or "").startswith("matplotlib") for i in v): return
    print(repr(v))

def _run(file, dirname, mode):
    with open(file, encoding="utf-8") as fh: src = textwrap.dedent(fh.read())   # a template written with indentation works
    lines = src.splitlines()
    linecache.cache["<cell>"] = (len(src), None, [l + "\n" for l in lines], "<cell>")
    old_in = sys.stdin; sys.stdin = io.StringIO("")
    ok = True
    try:
        try:
            tree = ast.parse(src, "<cell>", "exec")
            body = tree.body
            last = body[-1] if body else None
            show = mode == "exec" and isinstance(last, ast.Expr) and not src.rstrip().endswith(";")
            if isinstance(last, ast.Expr): body = body[:-1]
            exec(compile(ast.Module(body, tree.type_ignores), "<cell>", "exec"), G)
            if isinstance(last, ast.Expr):
                v = eval(compile(ast.Expression(last.value), "<cell>", "eval"), G)
                if mode == "exec": G["_lop_last"] = v
                if show and v is not None: _show_value(v)
            elif mode == "exec":
                t = last.targets[0] if isinstance(last, ast.Assign) and len(last.targets) == 1 else getattr(last, "target", None)
                G["_lop_last"] = G.get(t.id) if isinstance(t, ast.Name) else None
        except LopError as e:
            ok = False; sys.stderr.write("Error: " + str(e) + "\n")
        except SystemExit as e:
            ok = False; sys.stderr.write("The code called exit()\n")
        except BaseException as e:
            ok = False
            if isinstance(e, SyntaxError) and e.filename == "<cell>":
                sys.stderr.write("".join(traceback.format_exception_only(type(e), e)))
            else:
                frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == "<cell>"]
                if frames: sys.stderr.write("Traceback (most recent call last):\n" + "".join(traceback.format_list(frames)))
                sys.stderr.write("".join(traceback.format_exception_only(type(e), e)))
        if mode == "exec":
            try: _plots(dirname)
            except BaseException as e: sys.stderr.write("Could not write the plots: " + str(e) + "\n")
    finally:
        sys.stdin = old_in
    return ok

while True:
    line = proto.readline()
    if not line: break
    if not line.startswith("RUN "): continue
    _, rid, mode = line.split()[:3]
    dirname = proto.readline().rstrip("\n"); f = proto.readline().rstrip("\n")
    ok = _run(f, dirname, mode)
    mark = "\x01LOP-%s-%s-%d\x02" % (nonce, rid, 0 if ok else 1)
    for s in (sys.stdout, sys.stderr):
        s.flush(); s.write(mark); s.flush()
`;

const PROBE = "import sys, os, importlib.util as u, json; print(json.dumps({'exe': os.path.realpath(sys.prefix), 'version': sys.version.split()[0], 'pandas': u.find_spec('pandas') is not None, 'matplotlib': u.find_spec('matplotlib') is not None, 'numpy': u.find_spec('numpy') is not None}))";
export const PACKAGES = ["pandas", "matplotlib", "numpy"];

// Is this a Python we can use, and what does it have? -> {python, version, pandas, matplotlib, numpy, complete (all three there)} or {python, error}
export function probePython(python) {
  if (!path.isAbsolute(python) ? false : !existsSync(python)) return {python, error: "not found"};
  const r = spawnSync(python, ["-c", PROBE], {encoding: "utf8", cwd: os.tmpdir(), timeout: 30000});   // no -I: the session sees the user's packages too; cwd elsewhere so that no file of a project shadows a module
  if (r.error) return {python, error: r.error.code === "ENOENT" ? "not found" : r.error.message};
  if (r.status !== 0) return {python, error: (r.stderr || "python failed").trim().split("\n").pop()};
  let found; try { found = JSON.parse(r.stdout); } catch { return {python, error: "python answered something unexpected"}; }
  const [maj, min] = found.version.split(".").map(Number);
  if (maj !== 3 || min < 9) return {python, ...found, error: `Python ${found.version} is too old (3.9 or newer is needed)`};
  return {python, ...found, complete: PACKAGES.every((m) => found[m])};
}

// The Python session engine for the Python program `python`. mplConfig: where matplotlib keeps its font cache (default: its usual place)
export function createPy({python, mplConfig, idleMinutes = 60}) {
  return createSession({
    label: "Python", exe: python, ext: ".py", driver: DRIVER, args: (file, nonce) => ["-u", file, nonce], idleMinutes,
    env: {MPLBACKEND: "Agg", ...(mplConfig ? {MPLCONFIGDIR: mplConfig} : {}), PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1"},
    name: /^[A-Za-z_][A-Za-z0-9_]*$/, last: "_lop_last", emit: (want, name) => `_lop_emit(${JSON.stringify(want)}, ${JSON.stringify(name)})`
  });
}
