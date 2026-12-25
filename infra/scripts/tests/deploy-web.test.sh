#!/usr/bin/env bash
set -uo pipefail
. "$(dirname "$0")/check.sh"
deploy="$here/../deploy-web.sh"
dist=$(mktemp -d)
trap 'rm -rf "$FAKE_CALLS" "$dist"' EXIT

check 'a folder without a page is not deployed' 2 'build the page first' "$deploy" "$dist"
mkdir "$dist/assets" && touch "$dist/index.html" "$dist/config.json"
check 'files with a hash are kept for a year' 0 "/assets --only-show-errors --cache-control public, max-age=31536000, immutable" "$deploy" "$dist"
check 'index.html goes after everything that it names' 0 'third: index.html' \
  bash -c "'$deploy' '$dist' && grep '^s3' '$FAKE_CALLS' | sed -n 3p | grep -q '/index.html ' && echo third: index.html"
check 'the address of the API is never overwritten' 0 'config.json --only-show-errors --cache-control no-cache --no-overwrite' "$deploy" "$dist"
check 'nothing is deleted' 0 'nothing' \
  bash -c "'$deploy' '$dist'; grep -qE -- '--delete| rm ' '$FAKE_CALLS' || echo nothing"

check 'the end is when CloudFront has forgotten the old page' 0 'wait invalidation-completed --distribution-id E1 --id I1' "$deploy" "$dist"

# the function of CloudFront is ordinary JavaScript
spa() { node -e 'const { readFileSync } = require("node:fs"); eval(readFileSync(process.argv[1], "utf8") + ";console.log("+"`<${handler({ request: { uri: process.argv[2] } }).uri}>`)")' "$here/../../base/spa.js" "$1"; }
check 'a page inside the application is index.html' 0 '</index.html>' spa /events/5
check 'the root is index.html' 0 '</index.html>' spa /
check 'a file stays a file' 0 '</assets/index-B1.js>' spa /assets/index-B1.js
exit "$failed"
