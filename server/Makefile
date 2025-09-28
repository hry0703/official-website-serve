SHELL := /bin/bash

.PHONY: env-dev env-staging env-prod build dev start-staging start-prod

env-dev:
	@bash scripts/env-copy.sh development

env-staging:
	@bash scripts/env-copy.sh staging

env-prod:
	@bash scripts/env-copy.sh production

build:
	npm run build

dev:
	npm run start:dev:env

start-staging:
	NODE_ENV=staging node dist/main.js

start-prod:
	NODE_ENV=production node dist/main.js


