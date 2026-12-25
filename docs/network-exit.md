# How a task gets out to the internet, and what it costs

A task must reach ECR (its image), CloudWatch (its log), Parameter Store (its secrets) and SES (mail). All of them live outside our network. A private subnet has no way there. Four ways, eu-central-1, a month of 730 hours, prices of December 2026:

| Way | What is paid | A month | Weak side |
|---|---|---|---|
| **A public address for every task** (our choice) | $0.005 an hour each | 2 tasks: **$3.65 x 2 = $7.30** | only the security group stands before the task |
| NAT gateway in one zone | $0.045 an hour and $0.045 for every GB (price of Ohio; Frankfurt is to be checked), its own public address | $32.85 + $3.65 = **$36.50** and the traffic | one zone falls, both lose the way out; two gateways: $73 |
| Interface endpoints: `ecr.api`, `ecr.dkr`, `logs`, `ssm`; for S3 a gateway endpoint, free | $0.012 an hour for each endpoint in each zone, and about $0.01 for every GB | one zone: 4 x $8.76 = **$35.04**; two zones: $70.08 | only AWS is reachable; mail needs one more; every new service is a new line of the bill |
| IPv6 and an egress-only gateway | the addresses are free | **about $0** | every service must answer on IPv6: ECR does, under other names; the rest is to be checked |

For comparison: one task of ours is $10.36 a month. The usual picture «private subnets and a NAT gateway» costs more than the program it serves.

## What we chose

Tasks stand in the public subnets and have public addresses. The security group `api` lets in only the load balancer, so an address on the internet is not an open door. The database and the cache stand in the private subnets: they never begin a conversation, they need no way out.

## What is weak in it

- One wrong line in a security group, and the task is on the internet. That is why there is a test for the table of rules.
- The address of a task changes with every start: a partner who wants «your IP for the white list» cannot have it. A NAT gateway has one address for ever.
- The traffic to AWS goes by public addresses.

## When to choose again

An auditor asks for tasks without public addresses; a partner asks for a fixed address; there are more than about ten tasks ($3.65 each against $36.50 for one gateway).
