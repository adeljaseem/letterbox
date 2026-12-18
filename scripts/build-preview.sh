#!/usr/bin/env bash
# Builds a static, browser-only PREVIEW of the letterbox (no server, no database):
# letters are kept in the visitor's own browser and a sample reply appears after ~30 seconds.
# Useful for showing the design to someone. Output: ./preview-out/
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$(mktemp -d)"
mkdir -p "$WORK/app-src"
(cd "$ROOT" && tar --exclude=./node_modules --exclude=./.next --exclude=./.data --exclude=./preview-out -cf - .) | (cd "$WORK/app-src" && tar -xf -)
cp -al "$ROOT/node_modules" "$WORK/app-src/node_modules" 2>/dev/null || cp -R "$ROOT/node_modules" "$WORK/app-src/node_modules"
cd "$WORK/app-src"
rm -r app/api app/admin app/reply proxy.ts
cat > next.config.ts <<'CFG'
import type { NextConfig } from 'next';
const config: NextConfig = { output: 'export', assetPrefix: './', images: { unoptimized: true } };
export default config;
CFG
NEXT_PUBLIC_DEMO=1 npx next build
rm -rf "$ROOT/preview-out"
cp -r out "$ROOT/preview-out"
# Some static hosts reserve names that start with "_": move Next's asset folder to "nx/"
# and drop files only used for in-app navigation (this preview is a single page).
cd "$ROOT/preview-out"
mv _next nx
find nx -name '_*' -type f -delete
rm -rf _not-found _not-found.* __next.* 
find . -type f \( -name '*.html' -o -name '*.txt' -o -name '*.js' -o -name '*.css' \) -exec sed -i.bak 's#\./_next/#./nx/#g' {} + 
find . -name '*.bak' -delete
echo "Preview written to $ROOT/preview-out (open it with any static file server)."
