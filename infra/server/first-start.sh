#!/bin/bash
# runs as root. What it says is in /var/log/cloud-init-output.log
set -euxo pipefail
dnf install -y docker

# Amazon Linux has no package with `docker compose`: the file from GitHub, compared with its checksum
compose=/usr/local/lib/docker/cli-plugins/docker-compose
mkdir -p "${compose%/*}"
curl -fsSL --retry 5 -o "$compose" https://github.com/docker/compose/releases/download/v5.8.1/docker-compose-linux-x86_64
echo "cf2713394ca63900da5d00e0be12045634cea93a504e1ab2f2ae24eed7f2d359  $compose" | sha256sum --check
chmod +x "$compose"

# without a limit the logs of containers fill the disk
echo '{ "log-driver": "local" }' > /etc/docker/daemon.json
systemctl enable --now docker
docker compose version
