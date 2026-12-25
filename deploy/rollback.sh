#!/usr/bin/env bash
# rollback.sh [image]: the release before this one, or the one you name.
# The image goes back, the tables do not: it is safe only if the new migrations
# have not taken away anything that the old code reads
set -euo pipefail
cd "$(dirname "$0")"
. ./common.sh
exec ./deploy.sh "${1:-$(cat "$SERVER_DIR/.release.previous")}"
