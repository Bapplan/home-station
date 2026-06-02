set dotenv-load

# --- dev (native app + dockerized db) ---
db:
    docker compose -f compose.dev.yml up -d

db-down:
    docker compose -f compose.dev.yml down

back:
    cd backend && uv run manage.py runserver

worker:
    cd backend && uv run manage.py qcluster

front:
    cd frontend && npm run dev

migrate:
    cd backend && uv run manage.py makemigrations && uv run manage.py migrate

superuser:
    cd backend && uv run manage.py createsuperuser

index:
    cd backend && uv run manage.py index_knowledge_vault

scan-repos:
    cd backend && uv run manage.py scan_project_repos

check-services:
    cd backend && uv run manage.py check_services

discover-github:
    cd backend && uv run manage.py discover_github_repos

# --- typed API client ---
types:
    cd frontend && npx openapi-typescript http://localhost:8000/api/schema/ -o src/types/api.ts

# --- full prod-like stack ---
up:
    docker compose up --build

down:
    docker compose down

# --- quality ---
lint:
    cd backend && uv run ruff check . && uv run ruff format --check .

test:
    cd backend && uv run pytest
