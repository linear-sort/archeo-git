.PHONY: build-rust build-python build-ui all clean run

all: build-rust build-python build-ui

build-rust:
	cd rust-analyzer && cargo build --release

build-python:
	cd python-analyzer && pip install -r requirements.txt

build-ui:
	cd ui && npm install

clean:
	cd rust-analyzer && cargo clean
	rm -rf ui/node_modules
	rm -rf ui/dist
	rm -rf data/*.json

run-analysis:
	@echo "Usage: make run-analysis REPO=/path/to/repo"
	@if [ -z "$(REPO)" ]; then \
		echo "Error: REPO variable not set"; \
		exit 1; \
	fi
	mkdir -p data
	./rust-analyzer/target/release/git-analyzer $(REPO) > data/git-history.json
	python python-analyzer/analyze.py data/git-history.json > data/insights.json
	@echo "Analysis complete! Data saved to data/insights.json"

run-ui:
	cd ui && npm run dev
