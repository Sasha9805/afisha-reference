#!/usr/bin/env bash
# The files of the web page go to S3.
#   infra/scripts/deploy-web.sh apps/web/dist
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
export AWS_REGION="${AWS_REGION:-eu-central-1}"

dist=${1:-}
[ -f "$dist/index.html" ] || { echo "no index.html in <$dist>: build the page first" >&2; exit 2; }
bucket=$(terraform -chdir="$here/../base" output -raw web_bucket)
site=s3://$bucket

# 1. Vite puts a hash into the name of every file in assets/: another content is another name.
# So a copy may be kept for a year. No --delete: a tab opened yesterday still asks for the old files
aws s3 sync "$dist/assets" "$site/assets" --only-show-errors --cache-control 'public, max-age=31536000, immutable'

# 2. The names of these stay the same: «keep, but ask every time if it is still the same»
aws s3 sync "$dist" "$site" --only-show-errors --cache-control no-cache \
  --exclude 'assets/*' --exclude index.html --exclude config.json

# 3. The page itself goes last: all that it names is already there
aws s3 cp "$dist/index.html" "$site/index.html" --only-show-errors --cache-control no-cache

# config.json belongs to `make up`. Only if there is none: the empty one, the page shows examples
aws s3 cp "$dist/config.json" "$site/config.json" --only-show-errors --cache-control no-cache --no-overwrite
echo "the page is in $site"
