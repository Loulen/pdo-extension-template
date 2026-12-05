.PHONY: help ui build test lint clean

help:
	@echo "make build   Build every extension: its screen, then its executable, into dist/<id>/"
	@echo "make ui      Bundle the screens only"
	@echo "make test    Build the screens, then run the tests"
	@echo "make lint    rustfmt and clippy"
	@echo ""
	@echo "Install a build on a running PDO: pdo ext install --file dist/<id>"

node_modules: package-lock.json
	npm ci
	@touch node_modules

ui: node_modules
	node scripts/pack.mjs ui

build: ui
	cargo build --release --locked
	node scripts/pack.mjs stage

test: ui
	cargo test --locked

lint: ui
	cargo fmt --all -- --check
	cargo clippy --locked --all-targets -- -D warnings

clean:
	rm -rf target dist release extensions/*/ui/dist
