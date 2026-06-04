# ABOUTME: Developer task runner for the 3D mind map (dev servers, build, test).
# ABOUTME: `make dev` runs the Go API + Vite; `make build` produces one embedded binary.

ADDR ?= 127.0.0.1:8080
ROOT ?= .

.PHONY: dev backend frontend build test test-go test-web install clean

install:
	cd web && npm install

backend:
	go run ./cmd/mindmap -addr $(ADDR) -root $(ROOT)

frontend:
	cd web && npm run dev

dev:
	@echo "API on http://$(ADDR)  |  UI on http://localhost:5173 (proxies /api)"
	@$(MAKE) -j2 backend frontend

build:
	cd web && npm run build
	go build -o bin/mindmap ./cmd/mindmap
	@echo "Built bin/mindmap — run: ./bin/mindmap -root /path/to/folder"

test: test-go test-web

test-go:
	go test ./...

test-web:
	cd web && npm test

clean:
	rm -rf bin web/node_modules web/dist/assets web/dist/index.html
