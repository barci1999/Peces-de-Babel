.PHONY: help up up-build down restart ps logs logs-back logs-front \
        sh-back sh-front sh-db migrate generate db-tables clean \
        script run-script sync-piscineros

# Comandos por defecto si escribes solo `make`
help:
	@echo "Comandos disponibles:"
	@echo "  make up              -> Levanta los servicios en segundo plano"
	@echo "  make up-build        -> Reconstruye imágenes y levanta los servicios"
	@echo "  make down            -> Detiene y elimina contenedores y red"
	@echo "  make restart         -> Reinicia todos los servicios"
	@echo "  make ps              -> Muestra el estado de los contenedores"
	@echo "  make logs            -> Ver logs de todos los servicios"
	@echo "  make logs-back       -> Ver logs del backend"
	@echo "  make logs-front      -> Ver logs del frontend"
	@echo "  make sh-back         -> Abre shell en backend"
	@echo "  make sh-front        -> Abre shell en frontend"
	@echo "  make sh-db           -> Abre psql en la base de datos"
	@echo "  make migrate         -> Crea y aplica migración (ej: make migrate name=init_user)"
	@echo "  make generate        -> Regenera el cliente de Prisma en backend"
	@echo "  make db-tables       -> Lista las tablas en PostgreSQL"
	@echo "  make script          -> Ejecuta un script de src/scripts/ (ej: make script name=sync-piscineros)"
	@echo "  make run-script      -> Ejecuta un .ts por ruta relativa (ej: make run-script file=src/scripts/sync-piscineros.ts)"
	@echo "  make sync-piscineros -> Atajo para ejecutar src/scripts/sync-piscineros.ts"
	@echo "  make clean           -> Borra contenedores, red y volúmenes (CUIDADO: borra datos de BD)"

# --- Ciclo de vida Docker Compose ---
up:
	docker compose up -d

up-build:
	docker compose up -d --build

down:
	docker compose down

restart:
	docker compose restart

ps:
	docker compose ps

# --- Logs ---
logs:
	docker compose logs -f

logs-back:
	docker compose logs -f backend

logs-front:
	docker compose logs -f frontend

# --- Acceso a contenedores ---
sh-back:
	docker compose exec backend sh

sh-front:
	docker compose exec frontend sh

sh-db:
	docker compose exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB"'

# --- Base de datos y Prisma ---
# Uso: make migrate name=nombre_migracion
migrate:
	@if [ -z "$(name)" ]; then \
		echo "Error: indica un nombre. Ejemplo: make migrate name=add_piscine_user_and_observations"; \
		exit 1; \
	fi
	docker compose exec backend npx prisma migrate dev --name $(name)

generate:
	docker compose exec backend npx prisma generate --config prisma7.config.ts

db-tables:
	docker compose exec db sh -c 'psql -U "$$POSTGRES_USER" -d "$$POSTGRES_DB" -c "\dt"'

# --- Scripts del backend ---
# Uso: make script name=sync-piscineros
script:
	@if [ -z "$(name)" ]; then \
		echo "Error: indica el nombre del script. Ejemplo: make script name=sync-piscineros"; \
		exit 1; \
	fi
	docker compose exec backend npx tsx src/scripts/$(name).ts

# Uso: make run-script file=src/scripts/sync-piscineros.ts
run-script:
	@if [ -z "$(file)" ]; then \
		echo "Error: indica la ruta del archivo. Ejemplo: make run-script file=src/scripts/sync-piscineros.ts"; \
		exit 1; \
	fi
	docker compose exec backend npx tsx $(file)

sync-piscineros:
	docker compose exec backend npx tsx src/scripts/sync-piscineros.ts

# --- Limpieza total ---
clean:
	docker compose down -v