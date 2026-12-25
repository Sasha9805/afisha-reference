#!/usr/bin/env bash
# smoke.sh <image>: start the image with a new empty database, use it, delete everything
set -euo pipefail
cd "$(dirname "$0")"

export API_IMAGE=${1:?which image?}
export COMPOSE_PROJECT_NAME=afisha-smoke # its own containers and volumes
export COMPOSE_FILE=compose.release.yaml
export PUBLISH_PORT=${PUBLISH_PORT:-3100}
SERVER_DIR=$(mktemp -d)
export SERVER_DIR
export COMPOSE_ENV_FILES=$SERVER_DIR/.env.production.local

finish() {
  code=$?
  if [ "$code" != 0 ]; then docker compose logs --tail 20 migrate api worker || true; fi
  docker compose down --volumes --timeout 5
  rm -r "$SERVER_DIR"
}
trap finish EXIT

# secrets for one run: nobody has to keep them
cat > "$COMPOSE_ENV_FILES" <<END
NODE_ENV=production
DB_USER=afisha
DB_NAME=afisha
DB_PASSWORD=$(openssl rand -hex 24)
JWT_SECRET=$(openssl rand -hex 32)
END

docker compose up --detach --wait --wait-timeout 90
./check.sh
node scenario.mjs "http://127.0.0.1:$PUBLISH_PORT"
echo 'smoke: ok'
