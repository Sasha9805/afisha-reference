#!/usr/bin/env bash
set -uo pipefail
. "$(dirname "$0")/check.sh"
smoke="$here/../smoke.sh"
export PAUSE=0

# a small API: `commit` is what it was started with, `ready` is the code of /health/ready
site() {
  node -e '
    const [commit, ready] = process.argv.slice(1);
    require("node:http").createServer((q, r) => {
      r.statusCode = q.url === "/health/ready" ? Number(ready) : 200;
      r.end(JSON.stringify({ status: "ok", commit }));
    }).listen(0, "127.0.0.1", function () { console.log(this.address().port); });
  ' "$1" "$2" > "$FAKE_CALLS.port" &
  pid=$!
  for _ in $(seq 50); do [ -s "$FAKE_CALLS.port" ] && break; sleep 0.1; done
  url=http://127.0.0.1:$(cat "$FAKE_CALLS.port")
}

site new 200
check 'the new version answers' 0 ': new' "$smoke" "$url" new
check 'the old version is a failure' 1 'people do not see newer' "$smoke" "$url" newer
kill "$pid"
check 'silence is a failure' 1 '<no answer>' "$smoke" "$url" new
site new 503
check 'a version without a database is a failure' 1 'people do not see new' "$smoke" "$url" new
kill "$pid"
rm -f "$FAKE_CALLS.port"
exit "$failed"
