.PHONY: up down restart logs console backup restore update ps

up: ## Jalankan server (Docker)
	docker compose up -d

down: ## Matikan server
	docker compose down

restart: ## Restart server
	docker compose restart

logs: ## Lihat log mengikuti
	docker compose logs -f

console: ## Masuk console RCON
	./scripts/console.sh

backup: ## Backup data
	./scripts/backup.sh

restore: ## Restore: make restore FILE=backups/xxx.tar.gz
	./scripts/restore.sh $(FILE)

update: ## Update PaperMC ke terbaru (+ backup pengaman)
	./scripts/update.sh

ps: ## Status container
	docker compose ps
