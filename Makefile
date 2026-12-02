# Thin wrapper over the npm scripts so the common runs are one word.
NODE ?= node
TSC  ?= $(shell test -x node_modules/.bin/tsc && echo node_modules/.bin/tsc || echo tsc)

.PHONY: build test gen conform determinism bench bench-full chrome serve bars clean

build:
	$(TSC) -p tsconfig.json
	$(TSC) -p web/tsconfig.json

test: build
	$(NODE) --test "dist/tests/*.test.js"

gen: build
	$(NODE) dist/src/gen/cli.js --profile dev --out out/records.ndjson --summary out/records.summary.json

conform: build
	$(NODE) dist/src/conformance/cli.js

determinism: build
	$(NODE) dist/src/determinism/cli.js

bench: build
	$(NODE) dist/src/bench/cli.js --scale dev

bench-full: build
	$(NODE) dist/src/bench/cli.js --scale full

chrome: build
	$(NODE) dist/src/render/sample-cli.js out/chrome
	$(NODE) scripts/chrome-check.mjs out/chrome results/chrome.json

serve: build
	$(NODE) dist/src/server/main.js

bars: conform determinism bench

clean:
	rm -rf dist web/dist out results
