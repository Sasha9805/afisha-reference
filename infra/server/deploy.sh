#!/usr/bin/env bash
# From our computer: the folder deploy/ and this image go to the server.
#   infra/server/deploy.sh sha256:...
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
export AWS_REGION="${AWS_REGION:-eu-central-1}"

digest=${1:-}
[[ "$digest" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo 'a digest is expected: sha256:<64 letters>' >&2; exit 2; }
output() { terraform -chdir="$here" output -raw "$1"; }
instance=$(output instance_id)
image=$(output repository_url)@$digest

# there is no scp without SSH: a few small files travel inside the command itself
files=$(tar -cz -C "$here/../../deploy" common.sh compose.release.yaml deploy.sh check.sh rollback.sh -C "$here/files" . | base64 -w0)
commands=$(node -p 'JSON.stringify({ commands: process.argv.slice(1), executionTimeout: ["900"] })' -- \
  'set -eu' 'mkdir -p /opt/afisha && cd /opt/afisha' "echo $files | base64 -d | tar -xz --no-same-owner" "./start.sh $image")
id=$(aws ssm send-command --document-name AWS-RunShellScript --instance-ids "$instance" \
  --comment 'infra/server/deploy.sh' --parameters "$commands" --query Command.CommandId --output text)
echo "command $id, usually a minute or two" >&2

status=Pending
while [[ "$status" =~ ^(Pending|InProgress|Delayed)$ ]]; do
  sleep "${PAUSE:-5}"
  status=$(aws ssm get-command-invocation --command-id "$id" --instance-id "$instance" --query Status --output text)
done
aws ssm get-command-invocation --command-id "$id" --instance-id "$instance" \
  --query '[StandardOutputContent, StandardErrorContent]' --output text
echo "$status" >&2
[ "$status" = Success ]
