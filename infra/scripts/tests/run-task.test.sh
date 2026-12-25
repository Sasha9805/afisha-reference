#!/usr/bin/env bash
set -uo pipefail
. "$(dirname "$0")/check.sh"
run="$here/../run-task.sh"

check 'the command and the settings go to AWS as JSON' 0 \
  '{"containerOverrides":[{"name":"app","command":["node","-e","console.log(\"a b\")"],"environment":[{"name":"A","value":"1=2"}]}]}' \
  "$run" -e A=1=2 node -e 'console.log("a b")'
check 'the log of the task is printed' 0 'v26.15.0' "$run" node --version
FAKE_END='1\tEssential container in task exited' \
  check 'a failed container is a failed command' 1 'exit code: 1' "$run" node nothing.js
FAKE_END='None\tCannotPullContainerError' \
  check 'a container that has never started is a failure' 1 'CannotPullContainerError' "$run" node --version
FAKE_RUN='None\tMISSING' \
  check 'AWS has started nothing' 1 'not started: MISSING' "$run" node --version
FAKE_WAIT=5 FAKE_END='143\tstopped by hand' \
  check 'an interrupted task is stopped in AWS too' 124 'ecs stop-task' timeout 1 "$run" node dist/worker
FAKE_DOWN=1 check 'the stack is down: it says so' 3 'the stack is down' "$run" node --version
exit "$failed"
