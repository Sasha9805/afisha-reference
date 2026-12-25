#!/usr/bin/env bash
# The image that the pipeline has tested goes from GHCR to ECR. A copy, not a second build: the digest is the same.
#   infra/scripts/copy-image.sh ghcr.io/<user>/afisha-api@sha256:... sha-<commit>
set -euo pipefail
export AWS_REGION="${AWS_REGION:-eu-central-1}"

source=${1:-} tag=${2:-}
[[ "$source" =~ @(sha256:[0-9a-f]{64})$ && -n "$tag" ]] || { echo 'expected: <image>@sha256:<64 letters> <tag>' >&2; exit 2; }
digest=${BASH_REMATCH[1]}
repo=$(aws ecr describe-repositories --repository-names afisha-api --query 'repositories[0].repositoryUri' --output text)

# A tag in ECR is written once. The same job started again finds its own work, and this is fine
there=$(aws ecr list-images --repository-name afisha-api --query "imageIds[?imageTag=='$tag'].imageDigest" --output text)
if [ "$there" = "$digest" ]; then
  echo "$tag is already there"
  exit
elif [ -n "$there" ]; then
  echo "$tag is taken by another image: $there" >&2
  exit 1
fi

aws ecr get-login-password | docker login --username AWS --password-stdin "${repo%/*}" > /dev/null
# without `=false` one image is wrapped into a new list, and the list has another digest
docker buildx imagetools create --prefer-index=false --tag "$repo:$tag" "$source"

copied=$(docker buildx imagetools inspect "$repo:$tag" --format '{{.Manifest.Digest}}')
[ "$copied" = "$digest" ] || { echo "another image has arrived: $copied" >&2; exit 1; }
echo "$tag: $digest"
