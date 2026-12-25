# shellcheck shell=bash
# settings for deploy.sh and rollback.sh; smoke.sh gives its own
export SERVER_DIR=${SERVER_DIR:-$PWD} # .env.production.local, .release, .release.previous
export COMPOSE_FILE=${COMPOSE_FILE:-compose.release.yaml} # a server may add its own file after it
export COMPOSE_ENV_FILES=$SERVER_DIR/.env.production.local
export PUBLISH_PORT=${PUBLISH_PORT:-3000}
