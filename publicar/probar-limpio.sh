#!/bin/sh
# The whole test suite on what npm gets: a copy of this folder without comments. Run it before tagging: a test that leans on a comment
# of src/ (a planted red, say) passes in the repository and would stop `npm publish`.
set -eu
D="$(mktemp -d)"; trap 'rm -rf "$D"' EXIT
tar cf - --exclude .git --exclude node_modules . | (cd "$D" && tar xf -)
cd "$D"
node publicar/sin-comentarios.mjs . && node publicar/sin-comentarios.mjs --check .
npm test
