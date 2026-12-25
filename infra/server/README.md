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

`make server-down` deletes the server and its disk. A stopped server pays for the disk.
