.PHONY: help up down logs migrate revision seed reset dev test lint typecheck dump-seed-data db-check frontend-dev frontend-build

# When DATABASE_URL points at a cloud host (Neon, Supabase, Aiven, ...) we
# don't need docker-compose at all. Detect by checking for a known cloud TLD
# in the connection string from .env.
CLOUD_DB := $(shell test -f .env && grep -E '^DATABASE_URL=.*(neon\.tech|supabase\.co|aivencloud\.com|rds\.amazonaws\.com|render\.com|fly\.dev)' .env)

help:
	@echo "Nethrasap dev tasks"
	@echo ""
	@echo "  make up               Start Postgres + Redis (no-op if using cloud DB)"
	@echo "  make down             Stop containers"
	@echo "  make logs             Tail container logs"
	@echo "  make db-check         Verify DB connectivity (reads DATABASE_URL)"
	@echo ""
	@echo "  make migrate          Apply pending Alembic migrations"
	@echo "  make revision m=msg   Autogenerate a new Alembic revision"
	@echo "  make dump-seed-data   Export frontend mock data to JSON"
	@echo "  make seed             Populate the database with demo data"
	@echo "  make reset            Drop, recreate, re-seed (destructive)"
	@echo ""
	@echo "  make dev              Run FastAPI with hot-reload on :8000"
	@echo "  make test             Run pytest"
	@echo "  make lint             Ruff lint"
	@echo "  make typecheck        mypy"
	@echo ""
	@echo "  make frontend-dev     Vite dev server on :5173"
	@echo "  make frontend-build   Production build of the SPA"

up:
ifeq ($(CLOUD_DB),)
	docker compose up -d postgres redis
else
	@echo "✓ DATABASE_URL points at a cloud host — nothing to start locally."
	@echo "  Run 'make db-check' to verify connectivity."
endif

down:
ifeq ($(CLOUD_DB),)
	docker compose down
else
	@echo "✓ Cloud DB — nothing to stop."
endif

logs:
ifeq ($(CLOUD_DB),)
	docker compose logs -f --tail=200
else
	@echo "Logs live in your Neon/Supabase/cloud dashboard — not here."
endif

db-check:
	@cd backend && uv run python -c "\
import asyncio; \
from app.db import engine, _normalise_url; \
from app.config import get_settings; \
url, _ = _normalise_url(get_settings().database_url); \
host = url.split('@')[1].split('/')[0] if '@' in url else url; \
print(f'DB host: {host}'); \
asyncio.run((lambda: engine.dispose())()); \
print('✓ engine created — run make migrate to verify a real query');"

migrate:
	cd backend && uv run alembic upgrade head

revision:
	@if [ -z "$(m)" ]; then echo "usage: make revision m=\"your message\""; exit 1; fi
	cd backend && uv run alembic revision --autogenerate -m "$(m)"

dump-seed-data:
	node frontend/scripts/dump-seed-data.mjs

seed: dump-seed-data
	cd backend && uv run python -m scripts.seed

reset:
	cd backend && uv run python -m scripts.reset_db

dev:
	cd backend && uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

test:
	cd backend && uv run pytest -q

lint:
	cd backend && uv run ruff check .

typecheck:
	cd backend && uv run mypy app

frontend-dev:
	cd frontend && npm run dev

frontend-build:
	cd frontend && npm run build
