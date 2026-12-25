# infra

The cloud of afisha, in Terraform.

| Folder | What | State | Life |
|---|---|---|---|
| `bootstrap` | the bucket for the states of the others | a file on your computer | once |
| `base` | what costs cents: the network now, more later | `base/terraform.tfstate` in the bucket | stays |
| `app` | what costs by the hour | `app/terraform.tfstate` in the bucket | `make up` ... `make down`, every session |
| `modules/network` | our own module, `base` calls it | none: a module has no state | |

`app` reads the outputs of `base`, never the other way round. So: `base` first, `app` second; to delete, `app` first.

## Once on a computer

The AWS provider is 800 MB, and every folder wants its own copy. One copy for all of them:

```bash
mkdir -p ~/.terraform.d/plugin-cache
echo 'plugin_cache_dir = "$HOME/.terraform.d/plugin-cache"' >> ~/.terraformrc
```

## Once in an account

```bash
cd infra/bootstrap
cp terraform.tfvars.example terraform.tfvars      # your own suffix
terraform init && terraform apply
cp ../backend.hcl.example ../backend.hcl          # the name that apply has printed
cp ../app/terraform.tfvars.example ../app/terraform.tfvars   # the same name
```

Keep `infra/bootstrap/terraform.tfstate`: it is only on this computer.

## Every day, in the root of the repository

```bash
make base     # apply what stays
make up       # apply what costs by the hour
make down     # destroy it
make left     # what is still in the account
```
