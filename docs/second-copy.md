# What breaks when there are two copies of the API

One task is a quarter of a processor. Terraform can start a second one in a minute (`api_copies` in `infra/app`). The code cannot use it yet: some things live in the memory or on the disk of one process, and the load balancer sends every request to any of them.

| What | Where it lives now | What a person sees with two copies | The way out |
|---|---|---|---|
| Free seats by socket | `SeatsGateway` tells only the sockets of its own process | Half of the people see an old number until they open the screen again | `@socket.io/redis-adapter`: the copies tell each other through Redis |
| A socket that begins with ordinary requests (`polling`) | the session is in one process | `400 Session ID unknown`, again and again | our clients use `transports: ['websocket']`; or sticky sessions in the target group |
| Limits of requests | `ThrottlerModule` counts in memory | 5 attempts of a password become 10 | a storage in Redis for the throttler |
| Covers | `var/uploads` on the disk of the task | the picture is there, and at the next request 404. After a deploy it is gone even with one copy | S3 |

What is ready already: the cache and the queue are in Redis, sessions are tokens, the schedule lives only in the worker, the database counts places in a transaction.

The order: covers to S3 first (they are lost at every deploy today), then the sockets and the limits, then `api_copies = { min = 1, max = 3 }`.
