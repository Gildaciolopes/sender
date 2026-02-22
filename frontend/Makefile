IMAGE := sender_frontend:local
CONTAINER := sender_frontend_dev
DOCKERFILE := Dockerfile.dev

.PHONY: help build run exec logs stop build-prod

help:
	@echo "Frontend Makefile - build and run the frontend inside Docker"
	@echo "  make build        -> build frontend image"
	@echo "  make run          -> run frontend container (maps port 3000)"
	@echo "  make exec CMD=..  -> exec given command inside running container"
	@echo "  make logs         -> follow container logs"
	@echo "  make stop         -> stop the container"
	@echo "  make build-prod   -> create a production build inside docker image"

build:
	docker build -t $(IMAGE) -f $(DOCKERFILE) .

run: build
	docker run --rm -it -p 3000:3000 --name $(CONTAINER) --env-file ./.env -v $(PWD):/app $(IMAGE)

exec:
	docker exec -it $(CONTAINER) sh -c "$(CMD)"

logs:
	docker logs -f $(CONTAINER)

stop:
	docker stop $(CONTAINER) || true

build-prod: build
	docker run --rm -it -v $(PWD):/app $(IMAGE) npm run build
