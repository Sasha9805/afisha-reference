# One server or many services

`infra/server` is one machine with everything on it; `infra/app` is the same application from ready parts of AWS.

| What | On one server | In `infra/app` |
|---|---|---|
| The server is broken | nobody is there until a person comes | ECS starts a new task |
| The data | on its disk; a copy only if you make one | RDS makes a copy every day |
| A deploy | some seconds of silence | the old task works until the new one is ready |
| Updates of Linux, Docker, PostgreSQL | you, every month | AWS; you choose the time |
| A second copy | another server, another address, another disk | a number in Terraform |
| HTTPS | nginx and a certificate that you renew | CloudFront |
| Secrets | a file on the disk, for root | variables of the container, no file |
| A shell for repairs | always there, and this is how servers become unlike each other | only for an evening |
| Understand it | an hour | a week |
| Money, Frankfurt, 25.12.2026 | about $0.03 an hour with the address, plus the disk | several times more: docs/network-exit.md and the load balancer |

One server is an honest choice for a small thing that may sleep for an hour. The way out of it is easy here: the image and the settings are the same.

## What stays when the server is gone

| You do | The server | The disk | The address |
|---|---|---|---|
| stop | off, not paid | stays, is paid | is taken away; after a start there is another one |
| terminate, `make server-down` | gone | gone with it (`delete_on_termination`) | gone |

`destroy` deletes only what is written in the state. What it does not know: a snapshot made by hand, a second disk added in the console, a server started by the button «Launch instance». So after it look with your eyes: `make left`, then EC2 -> Volumes, Snapshots, Elastic IPs in the region.
