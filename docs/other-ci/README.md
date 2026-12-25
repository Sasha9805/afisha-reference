# The same pipeline in two other systems

For reading, nothing starts these files: GitLab looks for `.gitlab-ci.yml` and CodeBuild for
`buildspec.yml` in the root of a repository. The commands inside were run by hand in containers.

| Question | GitHub Actions, `api.yml` | GitLab CI, `gitlab-ci.yml` | AWS CodeBuild, `buildspec.yml` |
|---|---|---|---|
| What starts it? | `on:` | `workflow: rules`, `rules` of a job | not in the file: a webhook of the project |
| Only for some folders? | `paths`, a job with a filter | `rules: changes` | not in the file: a filter of the webhook |
| Where does it run? | `runs-on`, a new virtual machine | `image`, a container of a runner | not in the file: image and size of the project |
| What is a unit? | job, all at the same time | job in a `stage`; stages one after another | one machine, four phases one after another |
| Who waits for whom? | `needs` | `stage`, or `needs` | the order of the phases |
| A database beside it? | `services`, `127.0.0.1` and a port | `services`, its name is the address | `docker run` in our own command |
| What is kept between runs? | the cache of `setup-node` | `cache` | `cache`, in S3 or on the machine |
| What is given away? | `upload-artifact` | `artifacts` | `artifacts`, a bucket in S3 |
| Where are secrets? | `secrets.NAME`, environments | CI/CD variables, masked and protected | Parameter Store, Secrets Manager |
| What may it touch? | `permissions` of the job token | `CI_JOB_TOKEN`, settings of the project | the IAM role of the project |
| A cloud without a key? | `id-token: write` | `id_tokens` | the role is already there |
| Where is it deployed? | `environment` | `environment`, `when: manual` | not here: CodePipeline or CodeDeploy |
