#!/usr/bin/env bash
# One container in Fargate: start, wait for the end, print its log, answer with its exit code.
#   infra/scripts/run-task.sh node --version
#   infra/scripts/run-task.sh -e WORKER_ENABLED=true node dist/worker      Ctrl+C stops it in AWS too
set -euo pipefail
app="$(cd "$(dirname "$0")/../app" && pwd)"
export AWS_REGION="${AWS_REGION:-eu-central-1}"

output() { terraform -chdir="$app" output -raw "$1"; }

variables=()
while [ "${1:-}" = -e ]; do
  variables+=("$2")
  shift 2
done
[ $# -gt 0 ] || { echo 'what to run? For example: node --version' >&2; exit 2; }

cluster=$(output cluster)
log_group=$(output log_group)

# the same image, another command. Quotes and spaces are the business of JSON.stringify
overrides=$(node -e '
  const [count, ...rest] = process.argv.slice(1);
  const environment = rest.slice(0, count).map((line) => {
    const at = line.indexOf("=");
    return { name: line.slice(0, at), value: line.slice(at + 1) };
  });
  const command = rest.slice(count);
  console.log(JSON.stringify({ containerOverrides: [{ name: "app", command, environment }] }));
' -- "${#variables[@]}" "${variables[@]}" "$@")

# `run-task` can answer 0 and start nothing: then the reason is in `failures`
started=$(aws ecs run-task \
  --cluster "$cluster" --task-definition "$(output api_task)" --launch-type FARGATE \
  --network-configuration "$(output task_network)" --overrides "$overrides" \
  --propagate-tags TASK_DEFINITION --started-by run-task.sh \
  --query '[tasks[0].taskArn, failures[0].reason]' --output text)
IFS=$'\t' read -r task reason <<< "$started"
[[ "$task" == arn:* ]] || { echo "not started: ${reason:-no answer}" >&2; exit 1; }
id=${task##*/}
echo "task $id" >&2

stop() { aws ecs stop-task --cluster "$cluster" --task "$task" --reason 'stopped by hand' > /dev/null; }
wait_for_end() { aws ecs wait tasks-stopped --cluster "$cluster" --tasks "$task"; }

# a task forgotten in Fargate is paid until somebody stops it.
# `wait` gives up after ten minutes: then we stop the task as well
interrupted=
trap 'interrupted=1' INT TERM
if ! wait_for_end; then
  interrupted=1
  echo 'stopping the task' >&2
  stop
  wait_for_end || true
fi

# a container that has not started has no log
aws logs tail "$log_group" --log-stream-names "api/app/$id" --since 1h --format short || true

ended=$(aws ecs describe-tasks --cluster "$cluster" --tasks "$task" \
  --query 'tasks[0].[containers[0].exitCode, stoppedReason]' --output text)
IFS=$'\t' read -r code why <<< "$ended"
echo "exit code: $code ($why)" >&2
[ -z "$interrupted" ] || exit 130

# "STOPPED" is not "succeeded": only the code of the container tells. None: it has never started
[[ "$code" =~ ^[0-9]+$ ]] || exit 1
exit "$code"
