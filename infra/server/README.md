# One server

```bash
cp terraform.tfvars.example terraform.tfvars   # the bucket of the states, once
make server                                    # in the root of the repository; before it `make base`
```

A shell on it, without SSH, without a key and without an open port (needs the Session Manager plugin of the AWS CLI):

```bash
aws ssm start-session --region eu-central-1 --target "$(terraform -chdir=infra/server output -raw instance_id)"
sudo docker version
sudo tail /var/log/cloud-init-output.log       # what the first start said; it takes a minute or two
```

## The application

The image goes from GHCR into the registry of this stack, a copy with the same digest. Then `deploy/` goes to the server and does what it did on our own computer:

```bash
REPO=$(terraform -chdir=infra/server output -raw repository_url)
aws ecr get-login-password --region eu-central-1 | docker login --username AWS --password-stdin "${REPO%/*}"
docker buildx imagetools create --prefer-index=false --tag "$REPO:sha-<commit>" ghcr.io/<user>/afisha-api@sha256:<digest>

infra/server/deploy.sh sha256:<digest>
curl "$(terraform -chdir=infra/server output -raw url)/health/ready"     # only from the address in `my_ip`
```

The secrets are made by Terraform in Parameter Store, the server writes them into `/opt/afisha/.env.production.local` for root only.

## The end

`make server-down` deletes the server and its disk. A stopped server pays for the disk. When one server is enough and when it is not: `docs/one-server.md`.
