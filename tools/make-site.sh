#!/bin/sh
# Makes the project site (GitHub Pages, published from the docs/ folder) from README.md: docs/index.md is a copy with
# the paths changed for the site, so the text exists only once. Run it after the README changed, then commit docs/.
set -e
cd "$(dirname "$0")/.."
REPO=https://github.com/pr-ju/lop/blob/main
mkdir -p docs/assets
cp assets/logo-light.png assets/logo-dark.png docs/assets/
{
  printf -- '---\ntitle: "LOP: Local Observable Plot"\n---\n'
  printf '<!-- A copy of README.md made by tools/make-site.sh: change the README, not this file. -->\n\n'
  sed -e 's#src="docs/screenshots/#src="screenshots/#g' \
      -e "s#](LICENSE)#]($REPO/LICENSE)#g" \
      -e "s#](NOTICE)#]($REPO/NOTICE)#g" \
      -e "s#](THIRD-PARTY-NOTICES)#]($REPO/THIRD-PARTY-NOTICES)#g" \
      -e "s#](vscode/README.md#]($REPO/vscode/README.md#g" \
      README.md
} > docs/index.md
echo "docs/index.md made from README.md"
