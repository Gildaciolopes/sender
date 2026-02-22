IMAGE := sender_backend:local
CONTAINER := sender_backend_dev
DOCKERFILE := Dockerfile.dev

.PHONY: help build run exec logs stop migrate

help:
	@echo "Backend Makefile - build and run the backend inside Docker"
	@echo "  make build        -> build backend image"
	@echo "  make run          -> run backend container (maps port 3001)"
	@echo "  make exec CMD=..  -> exec given command inside running container"
	@echo "  make logs         -> follow container logs"
	@echo "  make stop         -> stop the container"
	@echo "  make migrate      -> run migrations inside the image"

build:
	docker build -t $(IMAGE) -f $(DOCKERFILE) .

run: build
	docker run --rm -it -p 3001:3001 --name $(CONTAINER) --env-file ./.env -v $(PWD):/app $(IMAGE)

exec:
	docker exec -it $(CONTAINER) sh -c "$(CMD)"

logs:
	docker logs -f $(CONTAINER)

stop:
	docker stop $(CONTAINER) || true

migrate: build
	docker run --rm --env-file ./.env -v $(PWD):/app $(IMAGE) npm run db:migrate
