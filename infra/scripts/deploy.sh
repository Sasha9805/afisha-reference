#!/usr/bin/env bash
# A new image goes to both services: the text, the tables, the API and the worker.
#   infra/scripts/deploy.sh sha256:...      an old digest is the way back
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
export AWS_REGION="${AWS_REGION:-eu-central-1}"

digest=${1:-}
[[ "$digest" =~ ^sha256:[0-9a-f]{64}$ ]] || { echo 'a digest is expected: sha256:<64 letters>' >&2; exit 2; }
services=(api worker)
cluster=$(terraform -chdir="$here/../app" output -raw cluster)

# a mistake in the digest is seen now, not after ten minutes of waiting
aws ecr describe-images --repository-name afisha-api --image-ids "imageDigest=$digest" > /dev/null

# 1. The newest text of each task with another image. Not the text that runs now: Terraform
# could have added a variable since then, and this is the way for it to reach the service
declare -A revision
for name in "${services[@]}"; do
  text=$(aws ecs describe-task-definition --task-definition "afisha-$name" --include TAGS --output json | node -e '
    const { taskDefinition: task, tags } = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    // AWS writes these itself and does not take them back
    for (const key of ["taskDefinitionArn", "revision", "status", "requiresAttributes", "compatibilities", "registeredAt", "registeredBy"]) delete task[key];
    for (const container of task.containerDefinitions) container.image = container.image.replace(/@.*/, "@" + process.argv[1]);
    console.log(JSON.stringify(tags?.length ? { ...task, tags } : task));
  ' "$digest")
  revision[$name]=$(aws ecs register-task-definition --cli-input-json "$text" \
    --query taskDefinition.taskDefinitionArn --output text)
  echo "$name: ${revision[$name]##*/}"
done

# 2. The tables, from the new image. It fails: the services have not been touched.
# The old code works with the new tables for some minutes: a migration only adds
"$here/run-task.sh" node node_modules/typeorm/cli.js migration:run -d dist/db/data-source.js

# 3. The services
for name in "${services[@]}"; do
  aws ecs update-service --cluster "$cluster" --service "$name" --task-definition "${revision[$name]}" > /dev/null
done
echo 'waiting, usually some minutes'
stable=yes
aws ecs wait services-stable --cluster "$cluster" --services "${services[@]}" || stable=

# 4. "Stable" is not "new": after a rollback the service is stable too, with the old text
failed=
for name in "${services[@]}"; do
  now=$(aws ecs describe-services --cluster "$cluster" --services "$name" --query 'services[0].taskDefinition' --output text)
  if [ "$now" = "${revision[$name]}" ] && [ -n "$stable" ]; then
    echo "$name: new"
  else
    failed=1
    echo "$name: NOT DEPLOYED, now ${now##*/}. The last words of ECS:" >&2
    aws ecs describe-services --cluster "$cluster" --services "$name" --query 'services[0].events[:5].message' --output text | tr '\t' '\n' >&2
  fi
done
[ -z "$failed" ]
