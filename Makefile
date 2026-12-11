# Every common task for both apps in one place. Run `make help` to list them.
# Versions come from package-lock.json; nothing here pins a version.
# Heavy targets run one at a time under `nice`/`ionice` with a capped Node heap, so a laptop
# stays responsive while they work.

.DEFAULT_GOAL := help
SHELL := /bin/bash

LOW_PRIORITY := nice -n 19 ionice -c3
NODE_HEAP := NODE_OPTIONS=--max-old-space-size=2048
# The backend checkout the API types are generated from. It only needs `uv sync`; no server
# or database has to run. Override with: make api-types BACKEND_DIR=../civic-backend
BACKEND_DIR ?= $(firstword $(wildcard ../civic-backend-repo) ../civic-backend)
OPENAPI_SPEC := $(shell mktemp -u /tmp/civic-openapi-XXXXXX.json)
API_TYPES_GENERATOR := node packages/api-types/scripts/generate.mjs

# Writes the backend's OpenAPI document to $(OPENAPI_SPEC) straight from the FastAPI app.
define export_openapi_spec
	@test -d "$(BACKEND_DIR)" || (echo "no backend checkout at $(BACKEND_DIR); pass BACKEND_DIR=<path>" && exit 1)
	cd "$(BACKEND_DIR)" && uv run --frozen python -c \
		"import json; from app.main import app; print(json.dumps(app.openapi()))" > $(OPENAPI_SPEC)
endef

.PHONY: help install lint typecheck i18n-check tokens tokens-check test build-admin build-mobile-web api-types api-types-check \
        check run-admin run-mobile run-mobile-web clean

help: ## Show this list
	@grep -E '^[a-z0-9-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-18s %s\n", $$1, $$2}'

# Dependencies
install: ## Install every workspace (admin, mobile, packages/*) from package-lock.json
	$(LOW_PRIORITY) npm ci

# Quality
lint: ## ESLint both apps (both always run, so one report shows every finding)
	@status=0; \
		$(LOW_PRIORITY) npm run lint --workspace admin || status=1; \
		$(LOW_PRIORITY) npm run lint --workspace mobile || status=1; \
		exit $$status

typecheck: ## tsc --noEmit in both apps and in every package under packages/
	$(LOW_PRIORITY) npm run typecheck --workspace admin
	$(LOW_PRIORITY) npm run typecheck --workspace mobile
	$(LOW_PRIORITY) npm run typecheck --workspace @civic/api-types
	$(LOW_PRIORITY) npm run typecheck --workspace @civic/domain
	$(LOW_PRIORITY) npm run typecheck --workspace @civic/ui-tokens
	$(LOW_PRIORITY) npm run typecheck --workspace @civic/api-client

i18n-check: ## Mobile translations: every key in en, gu and hi with the same {params}; lists literal text left in screens
	npm run i18n-check --workspace mobile

test: ## Admin Jest suite (the live suite needs RUN_LIVE_API_TESTS=1)
	$(LOW_PRIORITY) npm test --workspace admin -- --maxWorkers=2

build-admin: ## Production build of the admin console, as a smoke test
	$(LOW_PRIORITY) env $(NODE_HEAP) NEXT_TELEMETRY_DISABLED=1 npm run build --workspace admin

build-mobile-web: ## Export the mobile app for web into mobile/dist, as a smoke test
	node scripts/copy-maplibre-worker.mjs mobile/public
	cd mobile && $(LOW_PRIORITY) env $(NODE_HEAP) CI=1 npx expo export --platform web --output-dir dist

# API types
api-types: ## Regenerate packages/api-types from the backend checkout (BACKEND_DIR)
	$(export_openapi_spec)
	$(API_TYPES_GENERATOR) --from $(OPENAPI_SPEC)
	@rm -f $(OPENAPI_SPEC)
	# Roles are not in OpenAPI, so endpoint-access.js is derived from the backend source.
	cd packages/api-types && python3 scripts/derive-endpoint-access.py "$(abspath $(BACKEND_DIR))"

api-types-check: ## Fail if packages/api-types is stale against the backend checkout
	$(export_openapi_spec)
	$(API_TYPES_GENERATOR) --from $(OPENAPI_SPEC) --check; status=$$?; rm -f $(OPENAPI_SPEC); exit $$status

tokens: ## Regenerate admin/app/tokens.css from packages/ui-tokens
	npm run tokens --workspace @civic/ui-tokens

tokens-check: ## Fail if admin/app/tokens.css is stale against packages/ui-tokens
	npm run tokens-check --workspace @civic/ui-tokens

check: lint typecheck i18n-check tokens-check test build-admin build-mobile-web api-types-check ## Everything CI runs, one step at a time

# Run
run-admin: ## Admin console with hot reload on http://localhost:3000 (needs admin/.env.local)
	npm run dev --workspace admin

run-mobile: ## Expo dev server for Expo Go on a phone on the same Wi-Fi (needs mobile/.env)
	cd mobile && npx expo start --lan

run-mobile-web: ## Mobile app in the browser on http://localhost:8081
	node scripts/copy-maplibre-worker.mjs mobile/public
	cd mobile && npx expo start --web --localhost

clean: ## Remove build output and caches (keeps node_modules)
	rm -rf admin/.next admin/coverage admin/tsconfig.tsbuildinfo mobile/dist mobile/.expo/web
