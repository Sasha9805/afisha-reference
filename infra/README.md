# infra

The cloud of afisha, in Terraform.

| Folder | What | State | Life |
|---|---|---|---|
| `bootstrap` | the bucket for the states of the others | a file on your computer | once |
| `base` | what costs cents: the network, the budget, the registry of images, the log, the roles, the letters, the web page; more later | `base/terraform.tfstate` in the bucket | stays |
| `app` | what costs by the hour: the database, the queue, the load balancer, two services, CloudFront; more later | `app/terraform.tfstate` in the bucket | `make up` ... `make down`, every session |
| `server` | another way: one EC2 server with everything on it. It takes only the network of `base`, `app` does not know about it | `server/terraform.tfstate` in the bucket | `make server` ... `make server-down` |
| `scripts` | small commands around `aws`, with tests on a made-up `aws` | none | |
| `modules/...` | our own modules: `base` calls `network` and `domain`, `app` calls `service`, twice | none: a module has no state | |

Why the tasks will stand in public subnets and there is no NAT gateway: `docs/network-exit.md`. What a task and a service are: `docs/compose-to-ecs.md`. Why there is one copy of the API: `docs/second-copy.md`. A name of our own: `docs/domain.md`.

`app` reads the outputs of `base`, never the other way round. So: `base` first, `app` second; to delete, `app` first.

## Once on a computer

The AWS provider is 800 MB, and every folder wants its own copy. One copy for all of them:

```bash
mkdir -p ~/course-build/aws-tools/plugin-cache
echo 'export TF_PLUGIN_CACHE_DIR="$HOME/course-build/aws-tools/plugin-cache"' >> ~/.bashrc
source ~/.bashrc
```

## Once in an account

```bash
cd infra/bootstrap
cp terraform.tfvars.example terraform.tfvars      # your own suffix
terraform init && terraform apply
cp ../backend.hcl.example ../backend.hcl          # the name that apply has printed
cp ../app/terraform.tfvars.example ../app/terraform.tfvars   # the same name
cp ../base/terraform.tfvars.example ../base/terraform.tfvars # your address
```

Keep `infra/bootstrap/terraform.tfstate`: it is only on this computer.

## Every day, in the root of the repository

```bash
make base     # apply what stays
make up       # apply what costs by the hour
make migrate  # the tables: after the first `make up` and after a restore; `make deploy` does it by itself
make down     # destroy it, with all the data
make left     # what is still in the account
make check    # format, types, linter, tests: no account, no money
```

## The image: from GHCR to ECR, the same one

The pipeline has tested one image and printed its digest. It is copied, not built again: the job `ecr` of `api.yml` does it, or by hand (`docker login ghcr.io` first, if the package is private):

```bash
infra/scripts/copy-image.sh ghcr.io/<user>/afisha-api@sha256:<digest> sha-<commit>
```

## One container, one time

```bash
infra/scripts/run-task.sh node --version     # start, wait, print the log, answer with the exit code of the container
aws logs tail /afisha/prod --since 1h --follow --region eu-central-1
```

## A new version

```bash
make deploy DIGEST=sha256:...    # the migrations, then the API and the worker; an old digest is the way back
```

The job `deploy` of `api.yml` does the same after every merge, if the stack is up. If it is down, the image waits in ECR. Before the next `make up` put the newest digest into `app/terraform.tfvars`, otherwise the old version comes back:

```bash
aws ecr describe-images --region eu-central-1 --repository-name afisha-api --filter tagStatus=TAGGED \
  --query 'reverse(sort_by(imageDetails, &imagePushedAt))[:3].[imageDigest, imageTags[0]]' --output table
```

Terraform makes the services, but does not move them to another image: after the first `make up` only `make deploy` does. The same is true for a variable of the container: `make up` writes a new revision of the text, `make deploy` with the same digest brings it to the service.

## GitHub

`base/pipeline.tf` lets the pipeline of this repository in, without keys. AWS must know the exact name of the repository, as GitHub writes it (with the numbers: a name can be taken over after you leave it, a number cannot):

```bash
gh api 'repos/{owner}/{repo}/actions/oidc/customization/sub'   # the beginning of `sub`: into base/terraform.tfvars
```

The other half is on GitHub: the table «Settings that are not in git» in the `README.md` of the root. Check: `gh workflow run aws-hello.yml`.

## Who runs `apply`

`base`: the pipeline. A pull request shows the plan on the page of the run, after the merge the same workflow makes the plan again and waits for an approval, then applies exactly it. The first time, and everything about `base/pipeline*.tf` that has locked the pipeline out, is `make base` by hand.

`app`: always a person. It is made and destroyed every session, and it costs by the hour.

## The web page

```bash
make web                                         # build, then the files go to S3; after a merge `web.yml` does it
terraform -chdir=infra/base output -raw web_url  # the address stays the same as long as `base` lives
```

`config.json` tells the page where the API is. `make up` writes it, `make down` takes it away; without it the page says so. `make web` puts an empty one only if there is none: then the page shows examples.

Nobody deletes the old `assets/`: a tab that was opened yesterday still asks for them.

## Something is wrong

A letter comes from `afisha-alerts` (open the link «Confirm subscription» in the first one, without it there is silence). Then:

1. The answer of the API has `X-Request-Id`. CloudWatch -> Logs Insights -> Saved queries -> `afisha/one request`: put the number there.
2. No number: `aws logs tail /afisha/prod --region eu-central-1 --since 15m --filter-pattern '{ $.level = "error" }'`.
3. A task does not start: `aws ecs describe-services --region eu-central-1 --cluster afisha --services api worker --query 'services[].events[:5].message'`.

During `make up` two letters about `api-down` and `worker-down` may come: the alarms are older than the tasks.

## The first admin

A person signs up as usual, then a task inside the network changes the role:

```bash
infra/scripts/run-task.sh node -e 'import("/app/dist/db/data-source.js").then(async ({ default: db }) => {
  await db.initialize();
  console.log(await db.query("update users set role = $1 where email = $2 returning id, role", ["admin", "you@example.com"]));
  await db.destroy();
})'
```

A real shell in a running container, for one evening: `make up ARGS='-var shell=true'`, `make deploy DIGEST=<the one that runs>` (only a new task has the door), then

```bash
TASK=$(aws ecs list-tasks --region eu-central-1 --cluster afisha --service-name api --query 'taskArns[0]' --output text)
aws ecs execute-command --region eu-central-1 --cluster afisha --task "$TASK" --container app --interactive --command sh
```

It needs the Session Manager plugin of the AWS CLI. The next `make up` without the variable and one more `make deploy` close the door.

## The data after `make down`

They are gone: the database, its daily copies, the queue. To keep them:

```bash
make snapshot                                        # a copy that no `destroy` touches
make down
make up ARGS='-var db_snapshot=afisha-20270110-2130' # another day: a new database with the old data
make snapshots                                       # copies are paid too: delete the old ones
```

A new version of the application: `make migrate` after the restore, the copy has the old tables.

## Secrets

`make base` makes them up and puts them into Parameter Store: `/afisha/prod/DB_PASSWORD`, `/afisha/prod/JWT_SECRET`. Nobody has to know them. A new value: `version` + 1 in `base/secrets.tf`, `make base`, then `make deploy` with the same digest: a running container keeps the old value.

```bash
# are all settings in their places? The check of the application itself, no database is needed
infra/scripts/run-task.sh node -e 'import("/app/dist/config/env.js").then((m) => { m.validateEnv(process.env); console.log("settings: ok") })'
```

## Something was made by hand: how to take it over

One time, in the stack where it belongs. For the budget, a file `infra/base/imports.tf`:

```hcl
import {
  to = aws_budgets_budget.monthly
  id = "123456789012:afisha-monthly" # your account : the name
}
```

`make base`, read the plan (`1 to import`, nothing to destroy), say `yes`, then delete the file: a test with a mocked provider does not accept an `import`. If there is no such budget in the account, no file is needed: Terraform makes one.
