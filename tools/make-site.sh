#!/bin/sh
# Makes the project site (GitHub Pages, Just the Docs theme, published from the docs/ folder) from README.md: one page per chapter.
# Change the README, run this, commit docs/. See tools/make-site.py.
exec python3 "$(dirname "$0")/make-site.py"
