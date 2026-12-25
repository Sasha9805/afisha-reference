# A name of our own

Not needed for the work. It costs money: the name itself every year, the zone every month, credits do not pay for a name. Without it the page and the API have the names of CloudFront.

1. Buy a name, in Route 53 or anywhere else. By hand: Terraform must not buy.
2. `infra/base/terraform.tfvars`: `domain = { name = "afisha.example", delegated = false }`, then `make base`. There is a zone now.
   Bought in Route 53: it has made a zone by itself. Delete that one, the other name servers are ours.
3. `terraform -chdir=infra/base output name_servers`: write these four at the seller of the name.
4. Wait until the world knows: `dig +short NS afisha.example` shows the same four. Minutes, sometimes a day.
5. `delegated = true`, `make base`: the certificate, then the page at `https://afisha.example`.
6. `make up`, then `make deploy` with the same digest: the API is at `https://api.afisha.example`, letters come from `no-reply@afisha.example`.

Installed mobile applications know the old address of the API. The name of CloudFront goes on working.

Away with it: take `domain` out, `make up`, `make base`. In this order: `app` still holds the certificate. The name itself stays yours till the end of the year; switch off its automatic renewal.
