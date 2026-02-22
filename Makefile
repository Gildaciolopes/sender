DC := docker compose

.PHONY: help up down build logs ps backend frontend migrate db-shell clean

help:
	@echo "Usage: make <target>"
	@echo "Targets:"
	@echo "  up            Start all services (docker compose up --build)"
	@echo "  down          Stop all services (docker compose down)"
	@echo "  build         Build images (docker compose build)"
	@echo "  ps            Show docker compose ps"
	@echo "  logs          Tail logs for all services"
	@echo "  backend       Start backend service only"
	@echo "  frontend      Start frontend service only"
	@echo "  migrate       Run backend database migrations"
	@echo "  db-shell      Open psql shell on the postgres service"
	@echo "  clean         Stop and remove volumes and orphans"

up:
	$(DC) up --build

down:
	$(DC) down

build:
	$(DC) build

ps:
	$(DC) ps

logs:
	$(DC) logs -f

backend:
	$(DC) up --build backend

frontend:
	$(DC) up --build frontend

# Run migrations via the backend container (requires backend service image)
migrate:
	$(DC) exec backend npm run db:migrate

db-shell:
	$(DC) exec postgres psql -U sender -d sender_db

clean:
	$(DC) down --volumes --remove-orphans
	docker system prune -f
