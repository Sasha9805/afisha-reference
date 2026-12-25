# From `compose.prod.yaml` to ECS

ECS starts containers and keeps them alive, like `docker compose up`, but on computers of AWS. Four words are enough:

| Word | What it is | In compose |
|---|---|---|
| **cluster** | a name that holds services and tasks together. With Fargate there is no server in it and it costs nothing | the project (`name: afisha-api`) |
| **task definition** | the text: image, command, memory, settings. It cannot be changed: every edit is a new revision, `afisha-api:7` | one block under `services:` |
| **task** | a running copy of this text, with its own address. It ends and never comes back | a container |
| **service** | keeps N tasks alive, replaces them at a deploy, connects them to a load balancer | `restart: unless-stopped` and `up -d` |

**Fargate** is where a task runs: AWS finds a computer, we pay for the seconds of the processor and the memory of the task.

## Line by line

| `compose.prod.yaml` | ECS | Different here |
|---|---|---|
| `image: afisha-api:local` | `image`, by digest, from ECR | there is no `build`: the image must already lie in a registry |
| `command: node dist/worker` | `command`, a list of words | no shell, no `$VARIABLES` in it |
| `environment` | `environment` | everybody who may read the task definition sees it |
| `env_file` with passwords | `secrets` + `valueFrom` | the text holds the name of a secret, ECS brings the value at the start |
| `ports: 127.0.0.1:3000:3000` | `portMappings: 3000` | no port of a host: every task has its own address |
| `healthcheck` | the health check of the target group; `healthCheck` for a container without a port | the `HEALTHCHECK` of an image is ignored |
| `depends_on: service_healthy` | nothing between services | the application must wait for its database by itself |
| `migrate`, `service_completed_successfully` | a task that is run once, before the services change | somebody must look at its exit code |
| `restart: unless-stopped` | a service | the new task has a new address |
| `read_only: true` | `readonlyRootFilesystem` | ECS Exec does not work with it |
| `volumes: uploads:` | `volumes` of the task | empty at every start, gone at the end; belongs to root if the image does not say otherwise |
| `security_opt: no-new-privileges` | nothing on Fargate | |
| `postgres`, `redis` | not containers any more: RDS and ElastiCache | |
| the network of compose, names `postgres`, `redis` | security groups; real DNS names | |
| `docker compose logs` | CloudWatch Logs | they cost money and stay after the task |

## The other ways to run a container in AWS

| Way | Why not here |
|---|---|
| App Runner | closed for new customers |
| ECS Express Mode | one command makes a service, a load balancer and HTTPS; but only for a web application: no worker without a port, 1 vCPU and 2 GB by default |
| EC2 and compose | works; the updates of the server, the second copy and a deploy without a pause are ours |
| EKS (Kubernetes) | the control plane alone costs money every hour, and it is another course |
| Lambda | a queue worker and sockets live long, a function does not |

ECS is not «Kubernetes of Amazon»: there are no pods, no YAML of its own, no plugins. It is closer to compose with a caretaker.
