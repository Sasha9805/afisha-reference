#!/usr/bin/env bash
# Is $API_IMAGE running here, and does it work? Only reads, so it can be used on a live server
set -euo pipefail
url=http://127.0.0.1:${PUBLISH_PORT:-3000}

# the answer must come from the new image, not from an old container that is still alive
commit=$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$API_IMAGE")
health=$(curl -fsS "$url/health")
echo "health: $health"
if [[ $health != *"\"commit\":\"$commit\""* ]]; then
  echo "expected the commit $commit" >&2
  exit 1
fi

echo "ready:  $(curl -fsS "$url/health/ready")"
# the code and the tables fit together. With `from`: the plain list may come from Redis
curl -fsS "$url/events?from=2000-01-01" > /dev/null
echo 'events: ok'

# `up --wait` knows nothing about the worker: a service without a healthcheck is «healthy»
# as soon as it is started. A worker that falls is started again, so look at it twice
worker() {
  docker inspect --format '{{.State.Status}} since {{.State.StartedAt}}' "$(docker compose ps --all --quiet worker)"
}
before=$(worker)
sleep 10
after=$(worker)
echo "worker: $after"
if [[ $after != running* || $after != "$before" ]]; then
  echo "the worker does not stay alive, 10 seconds ago: $before" >&2
  exit 1
fi
