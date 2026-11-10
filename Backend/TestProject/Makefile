# ═══════════════════════════════════════════════════════
# SGVTI Backend — Automation Makefile
# Clean Architecture — PostgreSQL Production Edition
# ═══════════════════════════════════════════════════════

# Evitar fallos de mutex en entornos Linux cuando /run/user/1000 no está disponible
export XDG_RUNTIME_DIR ?= /tmp

# ─── Variables de Configuración ────────────────────────
PROJECT      ?= TestProject.csproj
CONFIG       ?= Release
SERVICE      ?= sgvti-backend
SERVER_IP    ?= 172.17.1.83
API_PREFIX   ?= /sgvti/api
SERVER_USER  ?= yoramas
SERVER_SSH   ?= $(SERVER_USER)@$(SERVER_IP)
REMOTE_DIR   ?= /var/www/html/SGVTI/Backend
LOCAL_PUB    ?= ./publish-temp

# ─── Colores ANSI ──────────────────────────────────────
GREEN  := \033[0;32m
YELLOW := \033[0;33m
CYAN   := \033[0;36m
RED    := \033[0;31m
NC     := \033[0m

.PHONY: help restore build build-release run publish deploy deploy-remote deploy-local \
        status logs restart start stop health scalar swagger verify clean clean-all check

# ═══════════════════════════════════════════════════════
# Ayuda (Target por defecto)
# ═══════════════════════════════════════════════════════
help:
	@echo ""
	@echo "$(CYAN)╔══════════════════════════════════════════════════════════════╗$(NC)"
	@echo "$(CYAN)║       SGVTI Backend (Clean Architecture) — Automatización    ║$(NC)"
	@echo "$(CYAN)╚══════════════════════════════════════════════════════════════╝$(NC)"
	@echo ""
	@echo "  $(GREEN)DESPLIEGUE REMOTO AL SERVIDOR ($(SERVER_IP)):$(NC)"
	@echo "    $(YELLOW)make deploy$(NC)         Compila local, sube vía rsync a $(SERVER_IP) y reinicia servicio"
	@echo "    $(YELLOW)make deploy-remote$(NC)  Alias de make deploy"
	@echo "    $(YELLOW)make deploy-local$(NC)   Despliegue directo si estás dentro del servidor físico"
	@echo ""
	@echo "  $(GREEN)COMPILACIÓN Y DESARROLLO LOCAL:$(NC)"
	@echo "    $(YELLOW)make restore$(NC)        Restaura paquetes NuGet con variable de entorno segura"
	@echo "    $(YELLOW)make build$(NC)          Compila en modo Debug"
	@echo "    $(YELLOW)make build-release$(NC)  Compila en modo Release"
	@echo "    $(YELLOW)make check$(NC)          Verifica compilación rápida sin restaurar"
	@echo "    $(YELLOW)make run$(NC)            Ejecuta backend localmente con dotnet run"
	@echo "    $(YELLOW)make clean$(NC)          Limpia bin/ y obj/"
	@echo "    $(YELLOW)make clean-all$(NC)      Limpia bin/, obj/ y $(LOCAL_PUB)"
	@echo ""
	@echo "  $(GREEN)GESTIÓN REMOTA DEL SERVICIO ($(SERVICE) en $(SERVER_IP)):$(NC)"
	@echo "    $(YELLOW)make status$(NC)         Estado del servicio en el servidor"
	@echo "    $(YELLOW)make logs$(NC)           Logs en tiempo real (journalctl vía SSH)"
	@echo "    $(YELLOW)make restart$(NC)        Reinicia el backend en el servidor"
	@echo "    $(YELLOW)make stop$(NC)           Detiene el backend en el servidor"
	@echo "    $(YELLOW)make start$(NC)          Inicia el backend en el servidor"
	@echo ""
	@echo "  $(GREEN)DIAGNÓSTICO Y ACCESO:$(NC)"
	@echo "    $(YELLOW)make health$(NC)         Prueba de conectividad a la API (/Salas)"
	@echo "    $(YELLOW)make verify$(NC)         Diagnóstico de Kestrel, Nginx y PostgreSQL"
	@echo "    $(YELLOW)make scalar$(NC)         Muestra URL de documentación interactiva Scalar"
	@echo "    $(YELLOW)make swagger$(NC)        Muestra URL de Swagger UI"
	@echo ""

# ═══════════════════════════════════════════════════════
# Compilación Local
# ═══════════════════════════════════════════════════════
restore:
	@echo "$(CYAN)▶ Restaurando paquetes NuGet...$(NC)"
	dotnet restore $(PROJECT)

build:
	@echo "$(CYAN)▶ Compilando en modo Debug...$(NC)"
	dotnet build $(PROJECT) -c Debug

build-release:
	@echo "$(CYAN)▶ Compilando en modo Release...$(NC)"
	dotnet build $(PROJECT) -c Release

check:
	@echo "$(CYAN)▶ Verificación de compilación de la solución...$(NC)"
	dotnet build ../SGVTI.slnx --no-restore

run:
	@echo "$(CYAN)▶ Ejecutando backend en local...$(NC)"
	dotnet run --project $(PROJECT)

publish:
	@echo "$(CYAN)▶ Compilando y publicando en $(CONFIG)...$(NC)"
	@rm -rf $(LOCAL_PUB)
	dotnet publish $(PROJECT) -c $(CONFIG) -o $(LOCAL_PUB) --no-self-contained
	@echo "$(GREEN)✅ Publicado en $(LOCAL_PUB)/$(NC)"

# ═══════════════════════════════════════════════════════
# Despliegue Remoto al Servidor (172.17.1.83)
# ═══════════════════════════════════════════════════════
deploy: deploy-remote

deploy-remote: publish
	@echo ""
	@echo "$(CYAN)══════════════════════════════════════════════════════════$(NC)"
	@echo "$(CYAN)    Desplegando en Servidor Remoto $(SERVER_SSH)    $(NC)"
	@echo "$(CYAN)══════════════════════════════════════════════════════════$(NC)"
	@echo "$(CYAN)▶ [1/3] Deteniendo $(SERVICE) y preparando permisos en el servidor...$(NC)"
	ssh -t $(SERVER_SSH) "sudo systemctl stop $(SERVICE) && \
	                      sudo mkdir -p $(REMOTE_DIR)/publish && \
	                      sudo chown -R \$$(whoami):\$$(whoami) $(REMOTE_DIR)/publish"
	@echo "$(CYAN)▶ [2/3] Sincronizando binarios vía rsync (preservando .env del servidor)...$(NC)"
	rsync -avz --delete --exclude '.env' $(LOCAL_PUB)/ $(SERVER_SSH):$(REMOTE_DIR)/publish/
	@echo "$(CYAN)▶ [3/3] Restaurando permisos a www-data e iniciando servicio...$(NC)"
	ssh -t $(SERVER_SSH) "sudo chown -R www-data:www-data $(REMOTE_DIR)/publish && \
	                      sudo chmod -R 755 $(REMOTE_DIR)/publish && \
	                      sudo systemctl start $(SERVICE) && \
	                      sudo systemctl status $(SERVICE) --no-pager | head -n 12"
	@rm -rf $(LOCAL_PUB)
	@echo ""
	@echo "$(GREEN)╔══════════════════════════════════════════════════════════╗$(NC)"
	@echo "$(GREEN)║  ✅ Despliegue remoto exitoso en $(SERVER_IP)              ║$(NC)"
	@echo "$(GREEN)╚══════════════════════════════════════════════════════════╝$(NC)"
	@echo "  API:     http://$(SERVER_IP)$(API_PREFIX)"
	@echo "  Scalar:  http://$(SERVER_IP)$(API_PREFIX)/scalar/v1"
	@echo "  Swagger: http://$(SERVER_IP)$(API_PREFIX)/swagger"
	@echo ""

# Despliegue local (solo si se ejecuta directamente dentro del servidor)
deploy-local:
	@echo "$(CYAN)▶ Deteniendo servicio $(SERVICE)...$(NC)"
	-sudo systemctl stop $(SERVICE)
	@sudo mkdir -p $(REMOTE_DIR)/publish
	@sudo chown -R $$(whoami):$$(whoami) $(REMOTE_DIR)/publish
	dotnet publish $(PROJECT) -c $(CONFIG) -o $(REMOTE_DIR)/publish --no-self-contained
	sudo chown -R www-data:www-data $(REMOTE_DIR)/publish
	sudo chmod -R 755 $(REMOTE_DIR)/publish
	sudo systemctl start $(SERVICE)
	@sleep 2
	systemctl is-active $(SERVICE)

# ═══════════════════════════════════════════════════════
# Gestión Remota del Servicio Systemd (SSH con TTY -t)
# ═══════════════════════════════════════════════════════
status:
	ssh -t $(SERVER_SSH) "sudo systemctl status $(SERVICE) --no-pager"

logs:
	@echo "$(CYAN)▶ Logs en tiempo real de $(SERVICE) en $(SERVER_IP) (Ctrl+C para salir)...$(NC)"
	ssh -t $(SERVER_SSH) "sudo journalctl -u $(SERVICE) -f -n 50"

restart:
	@echo "$(CYAN)▶ Reiniciando $(SERVICE) en $(SERVER_IP)...$(NC)"
	ssh -t $(SERVER_SSH) "sudo systemctl restart $(SERVICE) && sudo systemctl status $(SERVICE) --no-pager | head -n 10"

start:
	@echo "$(CYAN)▶ Iniciando $(SERVICE) en $(SERVER_IP)...$(NC)"
	ssh -t $(SERVER_SSH) "sudo systemctl start $(SERVICE) && sudo systemctl status $(SERVICE) --no-pager | head -n 10"

stop:
	@echo "$(YELLOW)▶ Deteniendo $(SERVICE) en $(SERVER_IP)...$(NC)"
	ssh -t $(SERVER_SSH) "sudo systemctl stop $(SERVICE) && sudo systemctl status $(SERVICE) --no-pager | head -n 10"

# ═══════════════════════════════════════════════════════
# Verificación y Diagnóstico
# ═══════════════════════════════════════════════════════
health:
	@echo "$(CYAN)▶ Probando respuesta del backend vía Nginx (http://$(SERVER_IP)$(API_PREFIX)/salas)...$(NC)"
	@curl -s -i "http://$(SERVER_IP)$(API_PREFIX)/salas" | head -n 15

verify:
	@echo ""
	@echo "$(CYAN)══════════════════════════════════════════════════════════$(NC)"
	@echo "$(CYAN)   Diagnóstico Remoto SGVTI Backend ($(SERVER_IP))   $(NC)"
	@echo "$(CYAN)══════════════════════════════════════════════════════════$(NC)"
	@echo ""
	@echo "$(YELLOW)1. Estado del servicio systemd ($(SERVICE)):$(NC)"
	@ssh -t $(SERVER_SSH) "systemctl is-active $(SERVICE)" || echo "   $(RED)✗ Inactivo o no responde SSH$(NC)"
	@echo ""
	@echo "$(YELLOW)2. Conexión Kestrel remota (127.0.0.1:5000):$(NC)"
	@ssh $(SERVER_SSH) "curl -s -o /dev/null -w '   HTTP Code: %{http_code}\n' 'http://127.0.0.1:5000$(API_PREFIX)/salas'" || echo "   $(RED)✗ Falló Kestrel remoto$(NC)"
	@echo ""
	@echo "$(YELLOW)3. Proxy Nginx externo (http://$(SERVER_IP)$(API_PREFIX)/salas):$(NC)"
	@curl -s -o /dev/null -w "   HTTP Code: %{http_code}\n" "http://$(SERVER_IP)$(API_PREFIX)/salas" || echo "   $(RED)✗ No responde Nginx$(NC)"
	@echo ""
	@echo "$(YELLOW)4. Enlaces de Documentación:$(NC)"
	@echo "   Scalar:  http://$(SERVER_IP)$(API_PREFIX)/scalar/v1"
	@echo "   Swagger: http://$(SERVER_IP)$(API_PREFIX)/swagger"
	@echo ""
	@echo "$(CYAN)══════════════════════════════════════════════════════════$(NC)"

scalar:
	@echo "$(GREEN)Documentación Interactiva Scalar:$(NC)"
	@echo "http://$(SERVER_IP)$(API_PREFIX)/scalar/v1"
	@command -v xdg-open >/dev/null 2>&1 && xdg-open "http://$(SERVER_IP)$(API_PREFIX)/scalar/v1" || true

swagger:
	@echo "$(GREEN)Swagger UI (OpenAPI 3.1.0):$(NC)"
	@echo "http://$(SERVER_IP)$(API_PREFIX)/swagger"
	@command -v xdg-open >/dev/null 2>&1 && xdg-open "http://$(SERVER_IP)$(API_PREFIX)/swagger" || true

# ═══════════════════════════════════════════════════════
# Limpieza Local
# ═══════════════════════════════════════════════════════
clean:
	@echo "$(YELLOW)▶ Limpiando bin/ y obj/...$(NC)"
	-dotnet clean $(PROJECT) 2>/dev/null || true
	-rm -rf bin obj

clean-all: clean
	@echo "$(RED)▶ Eliminando carpeta temporal $(LOCAL_PUB)...$(NC)"
	-rm -rf $(LOCAL_PUB)
