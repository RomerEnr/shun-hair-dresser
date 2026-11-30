#!/bin/sh
# Compila la web para GitHub Pages y la publica en la rama gh-pages.
# Uso: npm run deploy   (BASE_PATH por defecto: /shun-hair-dresser;
#      con dominio propio en la raíz:  BASE_PATH=/ npm run deploy)
set -e
cd "$(dirname "$0")/.."
BASE_PATH="${BASE_PATH:-/shun-hair-dresser}" sh scripts/astro.sh build
touch dist/.nojekyll   # sin esto Pages ignora la carpeta _astro
[ -f CNAME ] && cp CNAME dist/
REMOTE="$(git remote get-url origin)"
TMP="$(mktemp -d)"
cp -R dist/. "$TMP"
cd "$TMP"
git init -q -b gh-pages
git add -A
git commit -q -m "Deploy $(date '+%Y-%m-%d %H:%M')"
git push -f "$REMOTE" gh-pages
rm -rf "$TMP"
