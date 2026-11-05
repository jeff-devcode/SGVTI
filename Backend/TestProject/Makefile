# ═══════════════════════════════════════════════════════
# SGVTI Backend — Makefile
# Uso: make <target>
# ═══════════════════════════════════════════════════════

# ─── Configuración ─────────────────────────────────────
PROJECT     ?= TestProject.csproj
SERVER      ?= usuario@172.17.1.83
REMOTE_DIR  ?= /var/www/html/SGVTI/Backend
LOCAL_PUB   ?= publish
SERVICE     ?= sgvti-backend
CONFIG      ?= Release

# ─── Colores ───────────────────────────────────────────
GREEN  := \033[0;32m
YELLOW := \033[0;33m
RED    := \033[0;31m
NC     := \033[0m

.PHONY: help restore build publish deploy deploy-local clean clean-all \
        run test status logs restart start stop health swagger verify

# ═══════════════════════════════════════════════════════
# Ayuda (target por defecto)
# ═══════════════════════════════════════════════════════
help:
	@echo ""
	@echo "$(GREEN)SGVTI Backend — Comandos disponibles$(NC)"
	@echo "──────────────────────────────────────────────────────"
	@echo "  $(YELLOW)make restore$(NC)       Restaurar paquetes NuGet"
	@echo "  $(YELLOW)make build$(NC)         Compilar en Debug"
	@echo "  $(YELLOW)make publish$(NC)       Publicar en Release"
	@echo "  $(YELLOW)make run$(NC)           Correr en local (dotnet run)"
	@echo "  $(YELLOW)make test$(NC)          Tests (dotnet test)"
	@echo "  $(YELLOW)make deploy$(NC)        Publish + subir a calidad + restart"
	@echo "  $(YELLOW)make deploy-local$(NC)  Publish + copiar local + restart"
	@echo "  $(YELLOW)make status$(NC)        Estado del servicio en el servidor"
	@echo "  $(YELLOW)make logs$(NC)          Logs del servicio (SSH)"
	@echo "  $(YELLOW)make restart$(NC)       Reiniciar servicio (SSH)"
	@echo "  $(YELLOW)make start$(NC)         Arrancar servicio (SSH)"
	@echo "  $(YELLOW)make stop$(NC)          Detener servicio (SSH)"
	@echo "  $(YELLOW)make health$(NC)        Probar endpoint /api/visitantes"
	@echo "  $(YELLOW)make swagger$(NC)       Abrir Swagger en navegador"
	@echo "  $(YELLOW)make verify$(NC)        Verificar que Kestrel y Nginx responden"
	@echo "  $(YELLOW)make clean$(NC)         Limpiar bin/ y obj/"
	@echo "  $(YELLOW)make clean-all$(NC)     Limpiar todo (bin, obj, publish)"
	@echo "──────────────────────────────────────────────────────"

# ═══════════════════════════════════════════════════════
# Compilación
# ═══════════════════════════════════════════════════════
restore:
	@echo "$(GREEN)▶ Restaurando paquetes NuGet...$(NC)"
	dotnet restore $(PROJECT)

build:
	@echo "$(GREEN)▶ Compilando (Debug)...$(NC)"
	dotnet build $(PROJECT) -c Debug

publish:
	@echo "$(GREEN)▶ Publicando en $(CONFIG)...$(NC)"
	dotnet publish $(PROJECT) -c $(CONFIG) -o $(LOCAL_PUB) /p:UseAppHost=false
	@echo "$(GREEN)✅ Publicado en $(LOCAL_PUB)/$(NC)"

run:
	@echo "$(GREEN)▶ Corriendo en local...$(NC)"
	dotnet run --project $(PROJECT)

test:
	@echo "$(GREEN)▶ Ejecutando tests...$(NC)"
	dotnet test

# ═══════════════════════════════════════════════════════
# Deploy
# ═══════════════════════════════════════════════════════
deploy: publish
	@echo "$(GREEN)▶ Subiendo publish a $(SERVER)...$(NC)"
	rsync -avz --delete --exclude='data' $(LOCAL_PUB)/ $(SERVER):$(REMOTE_DIR)/
	@echo "$(GREEN)▶ Ajustando permisos y reiniciando servicio...$(NC)"
	ssh $(SERVER) "sudo chown -R www-data:www-data $(REMOTE_DIR) && \
	               sudo find $(REMOTE_DIR) -type d -exec chmod 755 {} \; && \
	               sudo find $(REMOTE_DIR) -type f -exec chmod 644 {} \; && \
	               sudo chown -R www-data:www-data $(REMOTE_DIR)/data && \
	               sudo chmod -R 775 $(REMOTE_DIR)/data && \
	               sudo systemctl restart $(SERVICE)"
	@echo "$(GREEN)▶ Verificando...$(NC)"
	@sleep 3
	@ssh $(SERVER) "systemctl is-active $(SERVICE)" && \
	  echo "$(GREEN)✅ Deploy OK$(NC)" || \
	  (echo "$(RED)✗ Falló el arranque. Revisa: make logs$(NC)" && exit 1)

deploy-local: publish
	@echo "$(GREEN)▶ Copiando publish a $(REMOTE_DIR)...$(NC)"
	sudo rsync -avz --delete --exclude='data' $(LOCAL_PUB)/ $(REMOTE_DIR)/
	sudo chown -R www-data:www-data $(REMOTE_DIR)
	sudo chmod -R 755 $(REMOTE_DIR)
	sudo chmod -R 775 $(REMOTE_DIR)/data
	sudo systemctl restart $(SERVICE)
	@sleep 2
	systemctl is-active $(SERVICE)

# ═══════════════════════════════════════════════════════
# Servicio (SSH)
# ═══════════════════════════════════════════════════════
status:
	@ssh -t $(SERVER) "sudo systemctl status $(SERVICE) --no-pager"

logs:
	@echo "$(GREEN)▶ Logs de $(SERVICE) (Ctrl+C para salir)...$(NC)"
	ssh -t $(SERVER) "sudo journalctl -u $(SERVICE) -f"

restart:
	@ssh -t $(SERVER) "sudo systemctl restart $(SERVICE) && sudo systemctl status $(SERVICE) --no-pager | head -5"

start:
	@ssh -t $(SERVER) "sudo systemctl start $(SERVICE)"

stop:
	@ssh -t $(SERVER) "sudo systemctl stop $(SERVICE)"

# ═══════════════════════════════════════════════════════
# Verificación
# ═══════════════════════════════════════════════════════
health:
	@echo "$(GREEN)▶ Probando API vía Nginx...$(NC)"
	@curl -s -o /dev/null -w "HTTP %{http_code}\n" http://172.17.1.83/api/visitantes || true

swagger:
	@echo "$(GREEN)▶ Swagger: http://172.17.1.83/swagger/index.html$(NC)"
	@command -v xdg-open >/dev/null && xdg-open http://172.17.1.83/swagger/index.html || true

verify:
	@echo "$(GREEN)▶ Verificando backend...$(NC)"
	@echo ""
	@echo "$(YELLOW)1. Kestrel directo (127.0.0.1:5000):$(NC)"
	@ssh $(SERVER) "curl -s -o /dev/null -w 'HTTP %{http_code}\n' http://127.0.0.1:5000/api/visitantes" || true
	@echo ""
	@echo "$(YELLOW)2. Nginx proxy (172.17.1.83/api):$(NC)"
	@curl -s -o /dev/null -w "HTTP %{http_code}\n" http://172.17.1.83/api/visitantes || true
	@echo ""
	@echo "$(YELLOW)3. Swagger:$(NC)"
	@curl -s -o /dev/null -w "HTTP %{http_code}\n" http://172.17.1.83/swagger/index.html || true

# ═══════════════════════════════════════════════════════
# Limpieza
# ═══════════════════════════════════════════════════════
clean:
	@echo "$(YELLOW)▶ Limpiando bin/ y obj/...$(NC)"
	dotnet clean $(PROJECT) || true
	rm -rf bin obj

clean-all: clean
	@echo "$(RED)▶ Eliminando publish/...$(NC)"
	rm -rf $(LOCAL_PUB)
