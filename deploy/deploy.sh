#!/usr/bin/env bash
# deploy.sh <image>: this image works here after the script, or the old one works again
#   ./deploy.sh ghcr.io/<owner>/afisha-api@sha256:...
set -euo pipefail
cd "$(dirname "$0")"
. ./common.sh

new=${1:?which image? ghcr.io/<owner>/afisha-api@sha256:...}
if [[ $new != *sha256:* ]]; then
  echo 'a digest is needed: a tag can point to another image tomorrow, and there is no way back to it' >&2
  exit 2
fi
# the last release that passed the check. A broken one is never written here
old=$(cat "$SERVER_DIR/.release" 2> /dev/null || true)

start() {
  export API_IMAGE=$1
  docker compose up --detach --wait --wait-timeout 60 && ./check.sh
}

# 1. Everything slow or dangerous first: the old version still answers.
#    An error here stops the script, and nothing has changed for people
docker image inspect "$new" > /dev/null 2>&1 || docker pull "$new"
echo 'migrations:'
API_IMAGE=$new docker compose run --rm migrate | tail -n 3

# 2. The short silence: the containers are replaced
if start "$new"; then
  if [ -n "$old" ] && [ "$old" != "$new" ]; then echo "$old" > "$SERVER_DIR/.release.previous"; fi
  echo "$new" > "$SERVER_DIR/.release"
  echo "released $new"
  exit 0
fi

# 3. The way back
docker compose logs --tail 15 api worker
if [ -z "$old" ]; then
  echo 'the first release does not work, there is nothing to go back to' >&2
  exit 1
fi
echo "does not work, going back to $old"
if start "$old"; then
  echo "rolled back to $old"
else
  echo 'THE OLD VERSION DOES NOT WORK EITHER: look at the logs and the tables' >&2
fi
exit 1 # the server may be fine, the release is not
