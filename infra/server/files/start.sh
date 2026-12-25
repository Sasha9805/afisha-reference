#!/usr/bin/env bash
# On the server, as root: start.sh <registry>/afisha-server@sha256:...
# infra/server/deploy.sh brings this file and calls it
set -euo pipefail
cd "$(dirname "$0")"
image=$1
export AWS_REGION=${AWS_REGION:-eu-central-1}

secret() { aws ssm get-parameter --with-decryption --name "/afisha/server/$1" --query Parameter.Value --output text; }
db_password=$(secret DB_PASSWORD)
jwt_secret=$(secret JWT_SECRET)
(
  umask 077 # only root reads the file
  cat > .env.production.local << END
NODE_ENV=production
LOG_FORMAT=json
DB_USER=afisha
DB_NAME=afisha
DB_PASSWORD=$db_password
JWT_SECRET=$jwt_secret
END
)

# the ticket to ECR lives for 12 hours, so a new one at every deploy
aws ecr get-login-password | docker login --username AWS --password-stdin "${image%%/*}" > /dev/null

export COMPOSE_FILE=compose.release.yaml:compose.server.yaml PUBLISH_PORT=${PUBLISH_PORT:-80}
./deploy.sh "$image"
