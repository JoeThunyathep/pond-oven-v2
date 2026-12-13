#!/bin/bash
# Builds deploy/dist for https://pondoven.aspire-haus.com (Cloudflare Worker "pondoven-web", static files only).
# The game source keeps its GitHub Pages address; only the copy in dist/ gets this site's address.
#   ./deploy/build.sh && (cd deploy && npx wrangler@latest deploy)
set -euo pipefail
cd "$(dirname "$0")/.."
DIST=deploy/dist
rm -rf "$DIST" && mkdir -p "$DIST"
cp -R assets css js index.html privacy.html manifest.json favicon.ico robots.txt sitemap.xml "$DIST/"
cp deploy/_headers "$DIST/"
find "$DIST" -name .DS_Store -delete

OLD='natlada-haus\.github\.io/pond-oven-v2'
NEW='pondoven.aspire-haus.com'
# Cloudflare serves privacy.html at /privacy, and it (not GitHub Pages) hosts this copy.
find "$DIST" -type f \( -name '*.html' -o -name '*.js' -o -name '*.xml' -o -name '*.txt' -o -name '*.json' -o -name '*.css' \) \
  -exec perl -pi -e "s{$OLD/privacy\\.html}{$NEW/privacy}g; s{$OLD}{$NEW}g" {} +
perl -pi -e 's/GitHub Pages/Cloudflare/g' "$DIST/privacy.html"

if grep -rIl '✦' "$DIST"; then echo "four-point sparkle is back in the files above" >&2; exit 1; fi
if [ "$(grep -rhoE '\?v=20[0-9]+r[0-9]+' "$DIST/index.html" "$DIST/js" "$DIST/css" | sort -u | wc -l)" -ne 1 ]; then echo "mixed cache versions" >&2; exit 1; fi
if grep -rIl 'github\.io' "$DIST"; then echo "old address still in the files above" >&2; exit 1; fi
echo "built $DIST ($(find "$DIST" -type f | wc -l | tr -d ' ') files)"
