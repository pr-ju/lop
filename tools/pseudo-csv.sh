#!/bin/sh
# pseudo-csv.sh: make pseudo data from a CSV file (delimiter ;) with the same number of rows.
#
#   tools/pseudo-csv.sh input.csv > pseudo.csv
#   tools/pseudo-csv.sh input.csv pseudo.csv [seed]
#
# Design: the columns whose name starts with x_ are the input variables, the columns that start with y_ are the outputs.
# The result has exactly ONE row for every combination of the values of the x_ columns (all values that occur in the
# input are used, so the number of rows is the product of the numbers of different values; it can differ from the input).
# x_user is replaced by anonymous ids (user001, user002, ...), one for each different user. The y_ columns (and any other
# column) get new values like this, in the range of the original column:
#   - numbers   : a random number between the smallest and the largest value of the column;
#                 whole numbers stay whole, decimals get as many decimal places as the original
#                 (a decimal comma stays a decimal comma)
#   - other     : text (or a mix of text and numbers): a random pick from the values that occur in the column
#   - empty     : empty cells stay empty about as often as in the original
# Without x_ columns the output has as many rows as the input. The header line is copied.
# Not handled: ; inside quoted fields.

in=$1; out=$2; seed=${3:-$$}
[ -n "$in" ] && [ -f "$in" ] || { echo "usage: $0 input.csv [output.csv] [seed]" >&2; exit 1; }

gen() {
awk -F';' -v OFS=';' -v seed="$seed" '
function isnum(s) { return s ~ /^[-+]?([0-9]+([.,][0-9]*)?|[.,][0-9]+)([eE][-+]?[0-9]+)?$/ }
function places(s,   p, q) { q = s; sub(/[eE].*$/, "", q); p = index(q, ".") + index(q, ","); return p ? length(q) - p : 0 }
function rnd(lo, hi) { return lo + rand() * (hi - lo) }
BEGIN { srand(seed) }
{ sub(/\r$/, "") }
NR == FNR {                               # pass 1: collect the ranges
  if (FNR == 1) { nc = NF; for (i = 1; i <= NF; i++) head[i] = $i; next }
  rows++
  if (NF > nc) nc = NF
  for (i = 1; i <= nc; i++) {
    v = $i
    if (head[i] ~ /^x_/ && !((i, v) in seen)) { seen[i, v] = 1; xn[i]++; xv[i, xn[i]] = v }
    if (v == "") { empty[i]++; continue }
    n[i]++; vals[i, n[i]] = v
    if (isnum(v)) {
      x = v; gsub(",", ".", x); x += 0
      if (v ~ /,/) comma[i] = 1
      if (!(i in lo) || x < lo[i]) lo[i] = x
      if (!(i in hi) || x > hi[i]) hi[i] = x
      d = places(v); if (d > dec[i]) dec[i] = d
      num[i]++
    }
  }
  next
}
FNR == 1 {
  s = head[1]; for (i = 2; i <= nc; i++) s = s OFS head[i]; print s
  total = 1; for (i = 1; i <= nc; i++) if (head[i] ~ /^x_/) { if (xn[i] == 0) xn[i] = 1; total *= xn[i]; idx[i] = 1 }
  if (!total || total == 1 && !rows) total = rows
  if (total > 5000000) { print "too many combinations of the x_ columns: " total > "/dev/stderr"; exit 1 }
  for (r = 1; r <= total; r++) {
    s = ""
    for (i = 1; i <= nc; i++) {
      t = ""
      if (head[i] ~ /^x_/) {
        t = xv[i, idx[i]]
        if (head[i] == "x_user") t = sprintf("user%0" (length(xn[i]) < 3 ? 3 : length(xn[i])) "d", idx[i])
      }
      else if (empty[i] && rand() < empty[i] / rows) t = ""
      else if (n[i] && num[i] == n[i]) {
        x = rnd(lo[i], hi[i])
        if (dec[i] == 0) { x = lo[i] + int(rand() * (hi[i] - lo[i] + 1)); if (x > hi[i]) x = hi[i]; t = sprintf("%d", x) }
        else { t = sprintf("%." dec[i] "f", x); if (comma[i]) sub(/\./, ",", t) }
      }
      else if (n[i]) t = vals[i, 1 + int(rand() * n[i])]
      s = s (i > 1 ? OFS : "") t
    }
    print s
    for (i = nc; i >= 1; i--) if (head[i] ~ /^x_/) { if (++idx[i] <= xn[i]) break; idx[i] = 1 }   # next combination (the last x_ column runs fastest)
  }
  exit
}
' "$in" "$in"
}

if [ -n "$out" ]; then gen > "$out"; else gen; fi
