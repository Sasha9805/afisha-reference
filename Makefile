# the cloud of afisha. Every target that changes something shows a plan and waits for `yes`
.PHONY: base up down left

TF_BASE := terraform -chdir=infra/base
TF_APP  := terraform -chdir=infra/app
REGION  := eu-central-1

base:
	$(TF_BASE) init -input=false -backend-config=../backend.hcl
	$(TF_BASE) apply

up:
	$(TF_APP) init -input=false -backend-config=../backend.hcl
	$(TF_APP) apply

down:
	$(TF_APP) init -input=false -backend-config=../backend.hcl
	$(TF_APP) destroy

# only what has the tag Project=afisha, only one region
left:
	aws resourcegroupstaggingapi get-resources --region $(REGION) \
		--tag-filters Key=Project,Values=afisha \
		--query 'ResourceTagMappingList[].ResourceARN' --output table
