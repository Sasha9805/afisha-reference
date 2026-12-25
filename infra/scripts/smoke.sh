#!/usr/bin/env bash
# Is the new version what people see now? Asks from outside, through CloudFront. Writes nothing.
#   infra/scripts/smoke.sh https://<name>.cloudfront.net <commit>
set -euo pipefail
url=${1:?which address?} commit=${2:?which commit?}

for try in 1 2 3 4 5 6; do
  answer=$(curl -sS --max-time 10 "$url/health" || true)
  now=$(node -p 'try { JSON.parse(process.argv[1]).commit ?? "" } catch { "" }' "$answer")
  # both are needed: `commit` is about the version, `ready` is about its database (without Redis it is ready too)
  if [ "$now" = "$commit" ] && curl -sSf --max-time 10 -o /dev/null "$url/health/ready"; then
    echo "$url: $commit"
    exit
  fi
  echo "try $try: <${now:-no answer}>" >&2
  [ "$try" = 6 ] || sleep "${PAUSE:-10}"
done
echo "people do not see $commit" >&2
exit 1
