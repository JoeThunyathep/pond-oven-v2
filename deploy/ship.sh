#!/bin/bash
# Push main and put it live, in one go (Joe, 2026-12-14: every push to main is deployed).
#   ./deploy/ship.sh      commit on main first
set -euo pipefail
cd "$(dirname "$0")/.."
URL=https://pondoven.aspire-haus.com
[ "$(git branch --show-current)" = main ] || { echo "not on main" >&2; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "commit first:" >&2; git status --short >&2; exit 1; }
./deploy/build.sh
VER=$(grep -oE '20[0-9]+r[0-9]+' js/config.js | head -1)
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
page_is() { curl -fsS "$URL/?t=$(date +%s)" -o "$TMP/page" && grep -q "v=$VER" "$TMP/page"; }
same() { curl -fsS --compressed "$URL/$1?v=$2" -o "$TMP/f" && cmp -s "$TMP/f" "deploy/dist/$1"; }
# Browsers keep files by their version, so changed game files need a new one.
if page_is; then
  for f in js/game.js js/art.js js/rig.js js/content.js css/style.css css/r20.css; do same "$f" "$VER" || { echo "$f changed but the version is still $VER: run tools/bump.sh" >&2; exit 1; }; done
fi
export GH_TOKEN; GH_TOKEN=$(gh auth token --user JoeThunyathep)
git -c credential.helper= -c "credential.helper=!gh auth git-credential" push origin main
(cd deploy && npx wrangler@latest deploy)
for i in 1 2 3 4 5 6; do
  if page_is && same js/game.js "$VER" && same css/r20.css "$VER"; then echo "live: $URL $VER ($(git rev-parse --short HEAD))"; exit 0; fi; sleep 5
done
echo "deployed, but $URL does not serve $VER yet" >&2; exit 1
