# How a task gets out to the internet, and what it costs

A task must reach ECR (its image), CloudWatch (its log), Parameter Store (its secrets) and SES (mail). All of them live outside our network. A private subnet has no way there. Four ways, eu-central-1, a month of 730 hours, prices of 25 December 2026:

| Way | What is paid | A month | Weak side |
|---|---|---|---|
| **A public address for every task** (our choice) | $0.005 an hour each | 2 tasks: **$3.65 x 2 = $7.30** | only the security group stands before the task |
| NAT gateway in one zone | $0.052 an hour and $0.052 for every GB, its own public address | $37.96 + $3.65 = **$41.61** and the traffic | one zone falls, both lose the way out; two gateways: $83.22 |
| Interface endpoints: `ecr.api`, `ecr.dkr`, `logs`, `ssm`; for S3 a gateway endpoint, free | $0.012 an hour for each endpoint in each zone, and $0.01 for every GB | one zone: 4 x $8.76 = **$35.04**; two zones: $70.08 | only AWS is reachable; mail needs one more; every new service is a new line of the bill |
| IPv6 and an egress-only gateway | the addresses and the gateway are free | **$0**, but not enough alone | a Fargate task with both kinds of address still takes its image and secrets by IPv4; an IPv6-only task has no ECS Exec |

For comparison: one task of ours is $10.36 a month. One NAT gateway costs as much as four of them.

## What we chose

Tasks stand in the public subnets and have public addresses. The security group `api` lets in only the load balancer, so an address on the internet is not an open door. The database and the cache stand in the private subnets: they never begin a conversation, they need no way out.

## What is weak in it

- One wrong line in a security group, and the task is on the internet. That is why there is a test for the table of rules.
- The address of a task changes with every start: a partner who wants «your IP for the white list» cannot have it. A NAT gateway keeps one address.
- The traffic to AWS goes by public addresses.

## When to choose again

An auditor asks for tasks without public addresses; a partner asks for a fixed address; there are twelve tasks or more ($3.65 each against $41.61 for one gateway).
