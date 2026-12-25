# the cloud of afisha. Every target that changes something shows a plan and waits for `yes`
.PHONY: base up migrate snapshot snapshots deploy web down left check server server-down

TF_BASE := terraform -chdir=infra/base
TF_APP  := terraform -chdir=infra/app
TF_SRV  := terraform -chdir=infra/server
REGION  := eu-central-1
TFLINT  := tflint --config=$(CURDIR)/infra/.tflint.hcl

base:
	$(TF_BASE) init -input=false -backend-config=../backend.hcl
	$(TF_BASE) apply

up:
	$(TF_APP) init -input=false -backend-config=../backend.hcl
	$(TF_APP) apply $(ARGS)

# the database is not seen from here: the migrations go from a container that stands next to it
migrate:
	infra/scripts/run-task.sh node node_modules/typeorm/cli.js migration:run -d dist/db/data-source.js

# make deploy DIGEST=sha256:...  An old digest brings the old version back, but not the old tables
deploy:
	infra/scripts/deploy.sh $(DIGEST)

# the files of the page. The address of the API is not here: `make up` writes it
web:
	npm --prefix apps/web ci
	npm --prefix apps/web run build
	infra/scripts/deploy-web.sh apps/web/dist

# `make down` deletes the database with its data and its daily copies. A copy made by hand stays,
# and is paid ($0.1 or so for a GB every month) until it is deleted by hand
snapshot: NAME := afisha-$(shell date -u +%Y%m%d-%H%M)
snapshot:
	aws rds create-db-snapshot --region $(REGION) --db-instance-identifier afisha \
		--db-snapshot-identifier $(NAME) --tags Key=Project,Value=afisha --query DBSnapshot.Status
	aws rds wait db-snapshot-available --region $(REGION) --db-snapshot-identifier $(NAME)
	@echo "later: make up ARGS='-var db_snapshot=$(NAME)'"
	@echo "to delete: aws rds delete-db-snapshot --region $(REGION) --db-snapshot-identifier $(NAME)"

snapshots:
	aws rds describe-db-snapshots --region $(REGION) --snapshot-type manual --output table \
		--query 'DBSnapshots[].[DBSnapshotIdentifier, SnapshotCreateTime, AllocatedStorage, Status]'

down:
	$(TF_APP) init -input=false -backend-config=../backend.hcl
	$(TF_APP) destroy

# the topic about EC2: one server with everything on it, infra/server
server:
	$(TF_SRV) init -input=false -backend-config=../backend.hcl
	$(TF_SRV) apply

# the disk goes too, with the database on it
server-down:
	$(TF_SRV) init -input=false -backend-config=../backend.hcl
	$(TF_SRV) destroy

# only what has the tag Project=afisha. CloudFront has no region of its own: us-east-1 answers for it
left:
	set -e; for region in $(REGION) us-east-1; do \
		aws resourcegroupstaggingapi get-resources --region $$region \
			--tag-filters Key=Project,Values=afisha \
			--query 'ResourceTagMappingList[].ResourceARN' --output table; \
	done

# Everything that can be checked without an account and without money.
# It has its own folder in place of .terraform: in a stack that already works with the bucket
# even `init -backend=false` wants a sign-in
check: export TF_DATA_DIR := .terraform.check
check:
	terraform fmt -check -recursive infra
	$(TFLINT) --init
	set -e; for stack in bootstrap base server app; do \
		echo "== $$stack"; \
		terraform -chdir=infra/$$stack init -backend=false -input=false > /dev/null; \
		terraform -chdir=infra/$$stack validate; \
		$(TFLINT) --chdir=infra/$$stack; \
		terraform -chdir=infra/$$stack test; \
	done
	set -e; for t in infra/scripts/tests/*.test.sh; do echo "== $$t"; bash $$t; done
