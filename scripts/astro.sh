#!/bin/sh
# Ejecuta Astro siempre con el Node de .nvmrc, aunque la terminal tenga otro
# (p. ej. el /usr/local/bin/node 22.6 del sistema, que Astro no acepta).
cd "$(dirname "$0")/.." || exit 1
WANT="$(tr -d ' \nv' < .nvmrc)"
NODE_BIN="$HOME/.nvm/versions/node/v$WANT/bin"
if [ ! -x "$NODE_BIN/node" ]; then
  echo "Falta Node $WANT. Instálalo con:  nvm install $WANT" >&2
  exit 1
fi
PATH="$NODE_BIN:$PATH"
export PATH
exec "$NODE_BIN/node" ./node_modules/astro/bin/astro.mjs "$@"
