include .env

MAKEFLAGS += --no-print-directory

COMPOSE := docker compose -f docker-compose.${APP_ENV}.yml
APP_NAME := storyweaver-front
SERVER_NAME := storyweaver-server

f :=
art:
	@cat configs/scripts/arts/${f}.txt
	@echo

echo-system:
	@make art f=system

echo-buda:
	@make art f=buda

build:
	@$(COMPOSE) build --no-cache

build-cache:
	@$(COMPOSE) build

install-deps:
	@$(COMPOSE) run --rm --no-deps $(APP_NAME) npm install

# Build de produção (`next build`) — usado fora do ambiente local, onde o app roda `next start`.
app-build:
	@$(COMPOSE) run --rm --no-deps $(APP_NAME) npm run build

db-migrate:
	@$(COMPOSE) exec $(APP_NAME) npm run db:migrate

logs:
	@docker logs -f $(APP_NAME)

logs-server:
	@docker logs -f $(SERVER_NAME)

watch:
	@$(COMPOSE) up

clear-up:
	@$(COMPOSE) up -d

up:
	@make clear-up
	@make echo-system

down:
	@$(COMPOSE) down

restart:
	@make down
	@make up

update-build:
	@$(COMPOSE) build $(APP_NAME)
	@$(COMPOSE) up -d --no-deps $(APP_NAME)

c :=
exec:
	@$(COMPOSE) exec $(APP_NAME) $(c)

shell:
	@$(COMPOSE) exec -it $(APP_NAME) /bin/sh

lint:
	@make exec c="npm run lint"

# Atualiza produção/homologação depois de um `git pull`: o app fica parado durante o build
# (o nginx mostra a página de manutenção), as migrations rodam e o app volta.
update:
	@make step s=1 t=4 m="Stopping the app..."
	@$(COMPOSE) stop $(APP_NAME)
	@make step s=2 t=4 m="Installing dependencies (npm install)..."
	@make install-deps
	@make step s=3 t=4 m="Building the app (next build)..."
	@make app-build
	@make step s=4 t=4 m="Running database migrations and starting the app..."
	@$(COMPOSE) run --rm $(APP_NAME) npm run db:migrate
	@make clear-up
	@echo "░▒▓█ \033[38;2;22;198;12mStoryweaver\033[0m updated!"

# HTTPS em produção: `make certbot d=seu.dominio.com e=voce@email.com`
d :=
e :=
certbot:
	@$(COMPOSE) exec $(SERVER_NAME) certbot --nginx -d $(d) -m $(e) --agree-tos --no-eff-email --redirect --non-interactive

certbot-renew:
	@$(COMPOSE) exec $(SERVER_NAME) certbot renew --quiet
	@$(COMPOSE) exec $(SERVER_NAME) nginx -s reload

s :=
t :=
m :=
step:
	@echo
	@echo "█▓▒░ \033[38;2;255;196;12m[$(s)/$(t)]\033[0m $(m)"
	@echo

last-step:
	@echo
	@echo "░▒▓█ \033[38;2;22;198;12mStoryweaver\033[0m working!!!"
	@echo
	@make echo-buda
	@echo "\033[38;2;170;0;255m🞮\033[0m Vinícius Nolêto de Araújo"
	@echo "\033[38;2;170;0;255m🞉\033[0m GitHub: \033[38;2;88;166;255mhttps://github.com/viniciusNoleto\033[0m"
	@echo "\033[38;2;170;0;255m🞉\033[0m LinkedIn: \033[38;2;88;166;255mhttps://www.linkedin.com/in/vin%C3%ADcius-nol%C3%AAto-de-ara%C3%BAjo\033[0m"
	@echo

# Local: `next dev` com o código montado. Produção/homologação: também roda o `next build`.
ifeq ($(APP_ENV),local)
install:
	@make echo-system
	@make step s=1 t=5 m="Building the Docker image..."
	@make build
	@make step s=2 t=5 m="Installing dependencies (npm install)..."
	@make install-deps
	@make step s=3 t=5 m="Starting the containers..."
	@make clear-up
	@make step s=4 t=5 m="Running database migrations..."
	@make db-migrate
	@make step s=5 t=5 m="Finishing installation..."
	@make last-step
else
install:
	@make echo-system
	@make step s=1 t=6 m="Building the Docker images..."
	@make build
	@make step s=2 t=6 m="Installing dependencies (npm install)..."
	@make install-deps
	@make step s=3 t=6 m="Building the app (next build)..."
	@make app-build
	@make step s=4 t=6 m="Starting the containers..."
	@make clear-up
	@make step s=5 t=6 m="Running database migrations..."
	@make db-migrate
	@make step s=6 t=6 m="Finishing installation..."
	@make last-step
endif
