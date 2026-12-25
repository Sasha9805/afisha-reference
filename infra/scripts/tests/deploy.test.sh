#!/usr/bin/env bash
set -uo pipefail
. "$(dirname "$0")/check.sh"
deploy="$here/../deploy.sh"
new="sha256:$(printf '2%.0s' $(seq 64))"

check 'the new image goes into the newest text, the rest is as it was' 0 \
  "--cli-input-json {\"family\":\"afisha-worker\",\"cpu\":\"256\",\"containerDefinitions\":[{\"name\":\"app\",\"image\":\"registry/afisha-api@$new\"}],\"tags\":[{\"key\":\"Project\",\"value\":\"afisha\"}]}" \
  "$deploy" "$new"
check 'the service gets exactly this revision' 0 '--service api --task-definition arn:aws:ecs:eu-central-1:123456789012:task-definition/afisha-api:8' "$deploy" "$new"
check 'a tag is not a digest' 2 'a digest is expected' "$deploy" latest
FAKE_END='1\tEssential container in task exited' \
  check 'a failed migration stops the deploy' 1 'exit code: 1' "$deploy" "$new"
check '... and the services are not touched' 1 'nothing' \
  bash -c "FAKE_END='1\tx' '$deploy' $new; grep -q update-service '$FAKE_CALLS' || { echo nothing; exit 1; }"
FAKE_NOW=7 check 'a rollback is a failed deploy, though the service is stable' 1 'NOT DEPLOYED, now afisha-api:7' "$deploy" "$new"
FAKE_STABLE=255 check 'a wait without an end is a failed deploy' 1 'NOT DEPLOYED' "$deploy" "$new"
FAKE_DOWN=1 check 'the stack is down: nothing is touched' 3 'the stack is down' "$deploy" "$new"
exit "$failed"
