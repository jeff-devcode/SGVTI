# SGVTI Backend - Manual de Arquitectura, Despliegue, Monitoreo y Operaciones

> **Sistema de Registro y Control de Visitantes y Turnos de Atención (SGVTI)**  
> **Versión:** 1.0.0 (Producción)  
> **Framework:** ASP.NET Core (.NET 10 / .NET 8)  
> **Especificación API:** OpenAPI 3.1.0 (Scalar & Swagger)  
> **Persistencia:** Entity Framework Core con SQLite  
> **Servidor Destino:** Ubuntu 24.04.5 LTS (Kestrel + Nginx Reverse Proxy)

---

## Tabla de Contenidos

1. [Visión General del Sistema](#1-visión-general-del-sistema)
2. [Arquitectura de Software y Capas](#2-arquitectura-de-software-y-capas)
3. [Modelo de Dominio y Base de Datos](#3-modelo-de-dominio-y-base-de-datos)
4. [Especificación OpenAPI 3.1.0 y Pruebas](#4-especificación-openapi-310-y-pruebas)
5. [Catálogo de Endpoints REST](#5-catálogo-de-endpoints-rest)
6. [Guía de Despliegue en Ubuntu 24.04 LTS](#6-guía-de-despliegue-en-ubuntu-2404-lts)
7. [Configuración del Servicio en Systemd](#7-configuración-del-servicio-en-systemd)
8. [Configuración de Nginx y Convivencia con Angular](#8-configuración-de-nginx-y-convivencia-con-angular)
9. [Monitoreo, Logs y Diagnóstico en Producción](#9-monitoreo-logs-y-diagnóstico-en-producción)
10. [Scripts DevOps Automatizados](#10-scripts-devops-automatizados)
11. [Matriz de Solución de Problemas (Troubleshooting)](#11-matriz-de-solución-de-problemas-troubleshooting)
12. [Conexión a PostgreSQL, Ingeniería Inversa (Scaffolding) y Multi-Base de Datos](#12-conexión-a-postgresql-ingeniería-inversa-scaffolding-y-multi-base-de-datos)

---

## 1. Visión General del Sistema

El backend de **SGVTI** es una API REST empresarial diseñada para organizar, registrar y controlar el flujo de atención al ciudadano en sedes de atención e Inspectorías del Trabajo. 

### Capacidades Principales:
* **Recepción Ágil**: Registro simultáneo de visitantes y emisión de turnos correlativos diarios en un solo paso (`POST /api/turnos`).
* **Control de Salas y Colas de Espera**: Clasificación de turnos por sala con atención preferencial (adultos mayores, discapacidad) priorizada sobre el orden de llegada.
* **Panel Operativo para Funcionarios**: Registro disociado de marcas temporales:
  * Hora de llamado en sala (`HoraLlamado`).
  * Hora de inicio efectivo de atención (`HoraInicioAtencion`).
  * Hora de culminación (`HoraFinalizacion`).
  * Inasistencia al llamado (`NoPresentado`) y reasignación entre salas (`Transferido`).
* **Pantalla Pública de Turnos Segura**: Proyección anónima para monitores de salas de espera que no expone nombres ni cédulas de los ciudadanos.
* **Dashboard y Métricas en Tiempo Real**: Resumen de turnos emitidos, atendidos, en cola y desglose por sala.

---

## 2. Arquitectura de Software y Capas

La solución implementa una **Arquitectura en Capas Limpia (Clean Architecture)** desacoplando la lógica de negocio de la infraestructura y el acceso a datos.

```
TestProject/ (SGVTI.Api)
├── Core/
│   ├── Entities/               # Entidades de dominio base (BaseEntity, Visitante, TurnoAtencion)
│   └── Enums/                  # Catálogos de estado controlados (EstadoTurno)
├── Data/
│   ├── Configurations/         # Mapeos Fluent API de EF Core con índices de alto rendimiento
│   ├── SgvtiDbContext.cs       # DbContext con auditoría automática de fechas de modificación
│   └── DbInitializer.cs        # Verificación y creación de base de datos + datos semilla
├── Repositories/
│   ├── Interfaces/             # Contratos: IRepository<T>, IVisitanteRepository, ITurnoAtencionRepository, IUnitOfWork
│   └── Implementations/        # Implementaciones EF Core y transacciones atómicas
├── Services/
│   ├── Interfaces/             # Contratos de lógica de negocio (IVisitanteService, ITurnoAtencionService)
│   └── Implementations/        # Reglas de negocio, generación de correlativos T-001 y control de estados
├── Controllers/                # Controladores Web API REST con códigos de estado HTTP estándar
├── DTOs/                       # Contratos fuertemente tipados de entrada/salida y ApiResponse<T>
├── Middleware/                 # GlobalExceptionHandlerMiddleware para captura de errores
├── appsettings.json            # Configuración de cadena de conexión y logs
├── Program.cs                  # Contenedor de dependencias (DI), middleware, OpenAPI 3.1 y Kestrel
├── SGVTI.http                  # Colección de pruebas de integración HTTP
└── Test-Api-OpenApi31.ps1      # Suite automatizada de pruebas
```

### Flujo de Ejecución de una Petición:
```
[Cliente HTTP / Frontend Angular]
               │
               ▼
       [Controllers]            <-- Valida ModelState, orquesta DTOs y respuestas HTTP
               │
               ▼
        [Services]              <-- Reglas de negocio, validaciones y lógica de turnos
               │
               ▼
     [Repository / UoW]         <-- Abstracción de persistencia y consultas linq
               │
               ▼
      [DbContext EF Core]       <-- Mapeo ORM y control de cambios
               │
               ▼
       [SQLite Database]        <-- Archivo 'sgvti.db' en disco
```

---

## 3. Modelo de Dominio y Base de Datos

### 3.1 Entidades Principales

#### `Visitante` (`Visitantes`)
| Campo | Tipo | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `Id` | `bigint` | PK, Auto | Identificador primario |
| `Documento` | `nvarchar(30)` | Obligatorio, **Índice Único** | Cédula, DNI o pasaporte (ej. `V-18452136`) |
| `Nombres` | `nvarchar(100)` | Obligatorio | Nombres del ciudadano |
| `Apellidos` | `nvarchar(100)` | Obligatorio | Apellidos del ciudadano |
| `Telefono` | `nvarchar(30)` | Opcional | Teléfono de contacto |
| `CorreoElectronico` | `nvarchar(120)` | Opcional | Correo electrónico |
| `FechaCreacion` | `datetime` | Obligatorio | Fecha y hora UTC de registro |
| `FechaModificacion` | `datetime` | Opcional | Fecha y hora UTC de última edición |

#### `TurnoAtencion` (`TurnosAtencion`)
| Campo | Tipo | Restricción | Descripción |
| :--- | :--- | :--- | :--- |
| `Id` | `bigint` | PK, Auto | Identificador primario |
| `Numero` | `int` | Obligatorio | Correlativo numérico diario (1, 2, 3...) |
| `Codigo` | `nvarchar(20)` | Obligatorio | Código con formato público (ej. `T-001`, `T-025`) |
| `FechaTurno` | `date` | Obligatorio | Fecha de emisión (control de correlativo diario) |
| `Estado` | `nvarchar(30)` | Obligatorio, String Enum | `EnEspera`, `Llamado`, `EnAtencion`, `Atendido`, `NoPresentado`, `Cancelado`, `Transferido` |
| `Prioridad` | `bit` | Obligatorio (default 0) | Indica atención preferencial |
| `MotivoVisita` | `nvarchar(150)` | Obligatorio | Motivo del trámite o consulta |
| `Sala` | `nvarchar(100)` | Obligatorio | Sala o taquilla de atención asignada |
| `Funcionario` | `nvarchar(150)` | Opcional | Nombre del funcionario que atiende |
| `HoraLlamado` | `datetime` | Opcional | Timestamp exacto de la convocatoria |
| `HoraInicioAtencion` | `datetime` | Opcional | Timestamp del inicio de atención |
| `HoraFinalizacion` | `datetime` | Opcional | Timestamp de finalización |
| `Observaciones` | `nvarchar(500)` | Opcional | Notas, justificaciones o historial de transferencias |
| `VisitanteId` | `bigint` | FK a `Visitantes` | Relación con el ciudadano |

### 3.2 Índices de Base de Datos
* `IX_Visitantes_Documento`: Único, para búsquedas instantáneas por cédula.
* `IX_TurnosAtencion_FechaTurno_Sala_Numero`: Compuesto, optimiza el cálculo del siguiente turno correlativo.
* `IX_TurnosAtencion_Estado`: Para filtrado rápido de la cola de espera y pantallas.
* `IX_TurnosAtencion_FechaTurno`: Para la generación ágil de reportes diarios.

---

## 4. Especificación OpenAPI 3.1.0 y Pruebas

El proyecto implementa la especificación **OpenAPI 3.1.0** nativa de ASP.NET Core (.NET 10), configurado para operar de forma transparente tanto en local como bajo la subruta de producción `/sgvti/api`:

* **Subruta Base / Prefijo**: `/sgvti/api`
* **Redirección Raíz**: Acceder a `http://172.17.1.83/sgvti/api` redirige automáticamente a la interfaz interactiva.
* **Documento OpenAPI 3.1 JSON**: `http://172.17.1.83/sgvti/api/openapi/v1.json` (Local: `http://localhost:5136/sgvti/api/openapi/v1.json`)
* **Cliente Interactivo Moderno [Scalar](https://scalar.com)**: `http://172.17.1.83/sgvti/api/scalar/v1` (Local: `http://localhost:5136/sgvti/api/scalar/v1`)
* **Swagger UI Clásico**: `http://172.17.1.83/sgvti/api/swagger` (Local: `http://localhost:5136/sgvti/api/swagger`)

### Ejecución de Pruebas Automatizadas
Se incluye la suite de pruebas PowerShell `Test-Api-OpenApi31.ps1` que valida la especificación 3.1 y 13 endpoints funcionales bajo el prefijo configurado:

```powershell
# En Windows (PowerShell)
powershell -ExecutionPolicy Bypass -File Test-Api-OpenApi31.ps1
```

### Pruebas Interactivas con `SGVTI.http`
En Visual Studio o VS Code (con la extensión *REST Client*), abre el archivo `SGVTI.http` (apuntando a `@baseUrl = http://localhost:5136/sgvti/api`) y haz clic en **"Send Request"** sobre cualquiera de las llamadas preparadas.

---

## 5. Catálogo de Endpoints REST

Todas las respuestas exitosas y de error están envueltas en la estructura unificada `ApiResponse<T>`:
```json
{
  "success": true,
  "message": "Operación realizada con éxito",
  "data": { ... },
  "errors": []
}
```

### Módulo de Visitantes (`/sgvti/api/Visitantes`)
* `GET /sgvti/api/Visitantes?busqueda={texto}`: Lista y busca ciudadanos por cédula o nombre.
* `GET /sgvti/api/Visitantes/{id}`: Detalle de visitante por identificador primario.
* `GET /sgvti/api/Visitantes/documento/{doc}`: Detalle de visitante por número de documento.
* `POST /sgvti/api/Visitantes`: Registra un visitante (valida unicidad del documento).
* `PUT /sgvti/api/Visitantes/{id}`: Actualiza datos personales del visitante.
* `DELETE /sgvti/api/Visitantes/{id}`: Elimina visitante (solo si no posee turnos asociados).

### Módulo de Turnos de Atención (`/sgvti/api/Turnos`)
* `GET /sgvti/api/Turnos?fecha={yyyy-mm-dd}&sala={sala}&estado={estado}`: Turnos del día filtrados.
* `GET /sgvti/api/Turnos/{id}`: Detalle completo de un turno con datos del visitante.
* `GET /sgvti/api/Turnos/cola-espera?sala={sala}`: Cola de espera activa (turnos `EnEspera`, priorizando preferenciales y orden de llegada).
* `GET /sgvti/api/Turnos/pantalla-publica?limite=10`: Feed anónimo optimizado para televisores y pantallas de sala.
* `GET /sgvti/api/Turnos/resumen-diario?fecha={yyyy-mm-dd}`: Indicadores del día (total turnos, en espera, atendidos, desglose por sala).
* `POST /sgvti/api/Turnos`: Emite un nuevo turno. Admite `visitanteId` existente o datos personales (`documento`, `nombres`, `apellidos`) para registro automático en un paso.
* `PUT /sgvti/api/Turnos/{id}/llamar`: Convocatoria de funcionario (`Estado = Llamado`, marca `HoraLlamado`).
* `PUT /sgvti/api/Turnos/{id}/iniciar?funcionario={nombre}`: Inicia atención efectiva en taquilla (`Estado = EnAtencion`, marca `HoraInicioAtencion`).
* `PUT /sgvti/api/Turnos/{id}/finalizar?observaciones={notas}`: Concluye trámite (`Estado = Atendido`, marca `HoraFinalizacion`).
* `PUT /sgvti/api/Turnos/{id}/no-presentado?observaciones={notas}`: Registra inasistencia al llamado.
* `PUT /sgvti/api/Turnos/{id}/cambiar-estado`: Transición personalizada de estado.
* `POST /sgvti/api/Turnos/{id}/transferir?nuevaSala={sala}&motivo={motivo}&funcionario={nombre}`: Reasigna el turno a otra sala, recalculando el correlativo de destino y preservando el historial.

---

## 6. Guía de Despliegue en Ubuntu 24.04 LTS

### 6.1 Requisitos Previos en el Servidor
```bash
sudo apt update && sudo apt upgrade -y
# Instalar ASP.NET Core Runtime (v8 o v9/v10 según el SDK utilizado) y Nginx
sudo apt install -y dotnet-sdk-8.0 aspnetcore-runtime-8.0 nginx curl git
```

### 6.2 Publicación de Binarios Optimizados
En el servidor (o en tu máquina de compilación):
```bash
cd /var/www/html/SGVTI/Backend/TestProject

# Compilar para producción (Release) en la carpeta publish
sudo dotnet publish TestProject.csproj \
    -c Release \
    -o /var/www/html/SGVTI/Backend/publish \
    --no-self-contained
```

### 6.3 Configuración de Permisos y Propiedad (`www-data`)
> [!IMPORTANT]
> SQLite necesita permisos de escritura **sobre el archivo `sgvti.db` y sobre la carpeta contenedora `/publish`** para poder crear los archivos temporales `-wal` y `-shm`.

```bash
# Asignar usuario www-data
sudo chown -R www-data:www-data /var/www/html/SGVTI/Backend/publish

# Permisos para carpetas (775) y archivos (664)
sudo find /var/www/html/SGVTI/Backend/publish -type d -exec chmod 775 {} \;
sudo find /var/www/html/SGVTI/Backend/publish -type f -exec chmod 664 {} \;

# Permiso de ejecución en binarios apphost
sudo chmod +x /var/www/html/SGVTI/Backend/publish/SGVTI.Api* 2>/dev/null || true
```

---

## 7. Configuración del Servicio en Systemd

Crea el archivo de servicio para garantizar que la API se mantenga corriendo permanentemente y reinicie ante fallos del sistema:

```bash
sudo nano /etc/systemd/system/sgvti-backend.service
```

### Contenido del Archivo `/etc/systemd/system/sgvti-backend.service`:
```ini
[Unit]
Description=SGVTI Backend Web API (ASP.NET Core)
After=network.target

[Service]
WorkingDirectory=/var/www/html/SGVTI/Backend/publish
ExecStart=/usr/bin/dotnet /var/www/html/SGVTI/Backend/publish/SGVTI.Api.dll
User=www-data
Group=www-data

Restart=always
RestartSec=10
KillSignal=SIGINT
TimeoutStopSec=30
SyslogIdentifier=sgvti-backend

# Variables de entorno
Environment=ASPNETCORE_ENVIRONMENT=Production
Environment=DOTNET_PRINT_TELEMETRY_MESSAGE=false
Environment=DOTNET_CLI_HOME=/tmp
Environment=ASPNETCORE_URLS=http://127.0.0.1:5000
Environment=ASPNETCORE_FORWARDEDHEADERS_ENABLED=true

[Install]
WantedBy=multi-user.target
```

### Activación y Arranque del Servicio:
```bash
sudo systemctl daemon-reload
sudo systemctl enable sgvti-backend
sudo systemctl start sgvti-backend

# Comprobar estado activo
sudo systemctl status sgvti-backend
```

---

## 8. Configuración de Nginx y Convivencia con Angular

Nginx actúa como proxy inverso unificado. Expone en el puerto 80 la aplicación Frontend Angular en la raíz (`/`) y confina de manera estricta todo el Backend ASP.NET Core, sus controladores, la especificación OpenAPI y las interfaces interactivas (Scalar / Swagger) bajo el prefijo único `/sgvti/api`.

> [!IMPORTANT]
> **Regla de oro de `proxy_pass` sin barra final**:
> La directiva `proxy_pass http://127.0.0.1:5000;` **NO debe llevar barra (`/`) al final**. De esta forma, Nginx no recorta la ruta y traslada la URI completa (`/sgvti/api/...`) a Kestrel. ASP.NET Core procesa la subruta mediante el middleware `app.UsePathBase("/sgvti/api")`, garantizando que redirecciones, enlaces de Swagger UI y la carga de scripts de Scalar Reference funcionen sin romper rutas internas.

Edita el bloque de servidor:
```bash
sudo nano /etc/nginx/sites-available/sgvti
```

### Contenido completo de `/etc/nginx/sites-available/sgvti`:
```nginx
server {
    listen 80;
    server_name 172.17.1.83;

    # Ruta a los archivos estáticos compilados de Angular (dist/frontend/browser)
    root /var/www/html/SGVTI/Frontend/dist/frontend/browser;
    index index.html;

    client_max_body_size 20M;

    access_log /var/log/nginx/sgvti_access.log;
    error_log /var/log/nginx/sgvti_error.log;

    # =========================================================================
    # 1. PROXY INVERSO AL BACKEND .NET (Kestrel 127.0.0.1:5000)
    # Todos los endpoints, OpenAPI, Scalar y Swagger viven bajo /sgvti/api
    # =========================================================================
    location /sgvti/api {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;

        # Soporte WebSockets para SignalR (turnos en vivo y pantallas)
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $http_connection;

        # Preservar cabeceras originales del host y cliente
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_set_header X-Forwarded-Prefix /sgvti/api;

        # Timeouts de proxy recomendados
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # =========================================================================
    # 2. CACHÉ DE ARCHIVOS ESTÁTICOS DE ANGULAR
    # =========================================================================
    location ~* \.(?:ico|css|js|gif|jpe?g|png|woff2?|eot|ttf|svg)$ {
        expires 6M;
        access_log off;
        add_header Cache-Control "public, max-age=15552000, immutable";
        try_files $uri =404;
    }

    # =========================================================================
    # 3. ENRUTAMIENTO SPA ANGULAR (Evita error 404 al recargar rutas en Frontend)
    # =========================================================================
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### Habilitar y Recargar Nginx:
```bash
sudo ln -sf /etc/nginx/sites-available/sgvti /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

---

## 9. Monitoreo, Logs y Diagnóstico en Producción

### 9.1 Monitoreo de Procesos y Conexiones
```bash
# Estado del servicio .NET
sudo systemctl status sgvti-backend

# Verificar que Kestrel está escuchando en 127.0.0.1:5000
sudo ss -tulpn | grep 5000

# Probar la API de forma local sin pasar por Nginx
curl -i http://127.0.0.1:5000/sgvti/api/Turnos/resumen-diario

# Probar la redirección automática de la raíz a Scalar
curl -i http://172.17.1.83/sgvti/api
# Respuesta esperada: HTTP 302 -> Location: /sgvti/api/scalar/v1

# Probar la especificación OpenAPI 3.1.0 vía Nginx
curl -i http://172.17.1.83/sgvti/api/openapi/v1.json

# Probar la API a través de Nginx en la IP del servidor
curl -i http://172.17.1.83/sgvti/api/Turnos/resumen-diario
```

### 9.2 Lectura de Logs en Tiempo Real
```bash
# Logs del backend .NET en vivo
sudo journalctl -u sgvti-backend -f

# Logs de error del backend (últimas 50 líneas)
sudo journalctl -u sgvti-backend -p err -n 50

# Logs de peticiones HTTP en Nginx
sudo tail -f /var/log/nginx/sgvti_access.log

# Logs de errores de Nginx
sudo tail -f /var/log/nginx/sgvti_error.log
```

---

## 10. Scripts DevOps Automatizados

### 10.1 Script de Re-Despliegue Rápido (`deploy-backend.sh`)
Ubicación recomendada: `/var/www/html/SGVTI/deploy-backend.sh`

```bash
#!/usr/bin/env bash
set -e

echo "=== [1/4] Compilando Backend SGVTI ==="
cd /var/www/html/SGVTI/Backend/TestProject
dotnet publish TestProject.csproj -c Release -o /var/www/html/SGVTI/Backend/publish --no-self-contained

echo "=== [2/4] Configurando Permisos www-data ==="
chown -R www-data:www-data /var/www/html/SGVTI/Backend/publish
find /var/www/html/SGVTI/Backend/publish -type d -exec chmod 775 {} \;
find /var/www/html/SGVTI/Backend/publish -type f -exec chmod 664 {} \;

echo "=== [3/4] Reiniciando Servicio Systemd ==="
systemctl restart sgvti-backend

echo "=== [4/4] Verificando Salud de la API ==="
sleep 2
if systemctl is-active --quiet sgvti-backend; then
    echo "¡Despliegue exitoso! El servicio está activo."
else
    echo "ERROR: El servicio sgvti-backend no pudo iniciar."
    journalctl -u sgvti-backend -n 20 --no-pager
    exit 1
fi
```
Habilitar permisos: `sudo chmod +x /var/www/html/SGVTI/deploy-backend.sh`

### 10.2 Script de Respaldo de Base de Datos SQLite (`backup-db.sh`)
Ubicación recomendada: `/var/www/html/SGVTI/backup-db.sh`

```bash
#!/usr/bin/env bash
BACKUP_DIR="/var/backups/sgvti"
DB_SRC="/var/www/html/SGVTI/Backend/publish/sgvti.db"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")

mkdir -p "$BACKUP_DIR"

if [ -f "$DB_SRC" ]; then
    # Copia segura en caliente usando la herramienta sqlite3
    sqlite3 "$DB_SRC" ".backup '$BACKUP_DIR/sgvti_$TIMESTAMP.db'"
    # Comprimir respaldo
    gzip "$BACKUP_DIR/sgvti_$TIMESTAMP.db"
    # Conservar solo los últimos 30 días de respaldos
    find "$BACKUP_DIR" -type f -name "sgvti_*.db.gz" -mtime +30 -delete
    echo "Respaldo generado: $BACKUP_DIR/sgvti_$TIMESTAMP.db.gz"
else
    echo "No se encontró el archivo de base de datos en $DB_SRC"
fi
```
Programar en el cron diario (`crontab -e`):
```cron
0 2 * * * /var/www/html/SGVTI/backup-db.sh > /dev/null 2>&1
```

---

## 11. Matriz de Solución de Problemas (Troubleshooting)

| Síntoma / Error | Causa Probable | Solución Inmediata |
| :--- | :--- | :--- |
| **502 Bad Gateway en Nginx** | Kestrel no está corriendo o el puerto 5000 no responde. | Ejecuta `sudo systemctl status sgvti-backend`. Si falló, revisa `sudo journalctl -u sgvti-backend -e`. Verifica que `ASPNETCORE_URLS=http://127.0.0.1:5000` esté en el archivo `.service`. |
| **SqliteException: SQLite Error 14: 'unable to open database file'** | Permisos insuficientes para el usuario `www-data` sobre el archivo o directorio `/publish`. | Ejecuta `sudo chown -R www-data:www-data /var/www/html/SGVTI/Backend/publish` y `sudo chmod 775 /var/www/html/SGVTI/Backend/publish`. |
| **404 Not Found al recargar rutas en Angular (ej. `/recepcion`)** | Falta la directiva `try_files` en Nginx. | Asegúrate de tener `try_files $uri $uri/ /index.html;` en el bloque `location /` de `/etc/nginx/sites-available/sgvti`. |
| **Scalar / Swagger dan 404 buscando `/openapi/v1.json` o quedan en blanco** | La directiva `proxy_pass` en Nginx tiene una barra final (`http://127.0.0.1:5000/`) o falta el middleware `app.UsePathBase("/sgvti/api")` en `Program.cs`. | 1. En Nginx, define `proxy_pass http://127.0.0.1:5000;` sin barra final.<br>2. En `Program.cs`, asegura `app.UsePathBase("/sgvti/api")` antes de `MapOpenApi()` y `MapScalarApiReference()`. |
| **Error de CORS o 404 desde Frontend Angular** | Angular consulta `http://localhost:5136` o `/api` en vez de la subruta `/sgvti/api`. | En Angular (`environment.prod.ts`), establece `apiUrl: '/sgvti/api/api'`. |
| **El servicio no reinicia automáticamente al reiniciar el servidor** | El servicio no fue habilitado con `enable`. | Ejecuta `sudo systemctl enable sgvti-backend`. |

---

## 12. Conexión a PostgreSQL, Ingeniería Inversa (Scaffolding) y Multi-Base de Datos

Esta sección detalla cómo conectar el backend a una o varias bases de datos **PostgreSQL** existentes, generar automáticamente los modelos de entidades de las tablas requeridas **sin alterar ni escribir nada en la base de datos de origen**, y organizar una arquitectura con **múltiples DbContexts simultáneos**.

---

### 12.1 Instalación de Paquetes Necesarios

Para interactuar con PostgreSQL y ejecutar herramientas de ingeniería inversa en el proyecto:

```bash
# Navegar al directorio del proyecto
cd /var/www/html/SGVTI/Backend/TestProject   # En Linux
# o cd c:\laragon\www\SGVTI\Backend\TestProject  # En Windows

# 1. Driver de Entity Framework Core para PostgreSQL
dotnet add package Npgsql.EntityFrameworkCore.PostgreSQL

# 2. Herramientas de diseño y generación de código
dotnet add package Microsoft.EntityFrameworkCore.Design

# 3. Instalar/Actualizar la herramienta global dotnet-ef de CLI
dotnet tool install --global dotnet-ef || dotnet tool update --global dotnet-ef
```

---

### 12.2 Scaffolding (Ingeniería Inversa) de Tablas Específicas

> [!NOTE]
> **¿Por qué este proceso es 100% seguro para la base de datos existente?**  
> El comando `dbcontext scaffold` realiza **exclusivamente consultas de solo lectura** sobre el diccionario de datos (`information_schema` y catálogos `pg_catalog`). **No ejecuta ninguna instrucción DDL** (`CREATE`, `ALTER`, `DROP`) ni modifica registros existentes.

#### Comando para generar únicamente las tablas requeridas:

Si tienes una base de datos existente (por ejemplo `rnet_db` o `inspectorias_db`) y solo necesitas recuperar tablas puntuales (ej. `usuarios`, `salas` o tablas bajo un esquema específico como `sircvta`):

```bash
dotnet ef dbcontext scaffold \
  "Host=172.17.1.83;Port=5432;Database=nombre_bd_existente;Username=usuario_pg;Password=tu_password" \
  Npgsql.EntityFrameworkCore.PostgreSQL \
  --context ExternalPostgresDbContext \
  --context-dir Data \
  --output-dir Core/Entities/External \
  --table usuarios \
  --table salas \
  --no-pluralize \
  --no-onconfiguring \
  --force
```

#### Explicación de los parámetros clave:

* **`"Host=...;Database=..."`**: Cadena de conexión directa a PostgreSQL. *(Recomendación de seguridad: puedes usar un usuario de PostgreSQL con permisos estrictos de `GRANT SELECT` para garantizar a nivel de motor que nada pueda modificarse)*.
* **`Npgsql.EntityFrameworkCore.PostgreSQL`**: Proveedor oficial de EF Core para PostgreSQL.
* **`--context ExternalPostgresDbContext`**: Nombre de la clase `DbContext` que representará esta base de datos externa.
* **`--context-dir Data`**: Ubicación donde se creará el archivo del `DbContext`.
* **`--output-dir Core/Entities/External`**: Carpeta donde se generarán las clases C# de las entidades, manteniéndolas aisladas del dominio local.
* **`--table usuarios --table salas`**: **Filtro estricto**. Solo recupera las tablas indicadas, ignorando las demás tablas del sistema existente.
* **`--schema sircvta`** *(opcional)*: Si las tablas están dentro de un esquema específico de PostgreSQL.
* **`--no-onconfiguring`**: **Fundamental**. Evita que la cadena de conexión con contraseñas quede escrita en el código C# del `DbContext`. En su lugar, se inyectará de forma segura desde `appsettings.json`.
* **`--force`**: Permite regenerar los modelos si la estructura en la base de datos externa cambia en el futuro.

---

### 12.3 Configuración para Múltiples Bases de Datos (Multi-DbContext)

ASP.NET Core permite registrar tantos contextos de base de datos como sean requeridos, incluso mezclando diferentes motores (ej. SQLite local + PostgreSQL legado + PostgreSQL central).

#### 1. Configurar las cadenas de conexión en `appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Data Source=sgvti.db",
    "PostgresAuth": "Host=172.17.1.83;Port=5432;Database=db_usuarios_central;Username=app_sgvti;Password=Secret123;Pooling=true;",
    "PostgresInspectorias": "Host=172.17.1.83;Port=5432;Database=db_inspectorias_nacional;Username=app_sgvti;Password=Secret123;Pooling=true;"
  },
  "Logging": { ... }
}
```

#### 2. Registrar los contextos en el contenedor de dependencias (`Program.cs`):

```csharp
// =========================================================================
// Base de Datos 1: Local / SGVTI Operativo (SQLite)
// =========================================================================
builder.Services.AddDbContext<SgvtiDbContext>(options =>
{
    options.UseSqlite(builder.Configuration.GetConnectionString("DefaultConnection"));
});

// =========================================================================
// Base de Datos 2: Externa PostgreSQL (Usuarios / Central) - MODO LECTURA
// =========================================================================
builder.Services.AddDbContext<ExternalPostgresDbContext>(options =>
{
    options.UseNpgsql(builder.Configuration.GetConnectionString("PostgresAuth"));
    
    // Buenas prácticas: Desactiva el seguimiento de cambios por defecto para consultas más rápidas
    options.UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking);
});

// =========================================================================
// Base de Datos 3: Otra Base de Datos PostgreSQL si se requiere
// =========================================================================
// builder.Services.AddDbContext<InspectoriasDbContext>(options =>
// {
//     options.UseNpgsql(builder.Configuration.GetConnectionString("PostgresInspectorias"));
//     options.UseQueryTrackingBehavior(QueryTrackingBehavior.NoTracking);
// });
```

---

### 12.4 Blindaje de Solo Lectura (Garantizar Cero Modificaciones)

Si la base de datos PostgreSQL ya existe y está en producción con otros sistemas, puedes garantizar programáticamente que el backend de SGVTI **jamás altere datos** sobrescribiendo los métodos de guardado en la clase generada (`Data/ExternalPostgresDbContext.cs`):

```csharp
namespace SGVTI.Data;

public partial class ExternalPostgresDbContext : DbContext
{
    public ExternalPostgresDbContext(DbContextOptions<ExternalPostgresDbContext> options)
        : base(options)
    {
    }

    // Sobrescribir SaveChanges para bloquear escrituras accidentales
    public override int SaveChanges()
    {
        throw new InvalidOperationException("Esta base de datos externa es estrictamente de SOLO LECTURA.");
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        throw new InvalidOperationException("Esta base de datos externa es estrictamente de SOLO LECTURA.");
    }
}
```

---

### 12.5 Cómo usar Múltiples Bases de Datos en los Servicios

Puedes inyectar ambos contextos o sus respectivos repositorios en cualquier servicio para combinar datos fluidamente.

#### Ejemplo de Servicio Híbrido:
* Consulta funcionarios o salas desde la base de datos PostgreSQL existente.
* Emite y almacena el turno en la base de datos local SQLite.

```csharp
public class TurnoIntegradoService
{
    private readonly SgvtiDbContext _localDb;              // SQLite local
    private readonly ExternalPostgresDbContext _postgresDb; // PostgreSQL existente
    private readonly ILogger<TurnoIntegradoService> _logger;

    public TurnoIntegradoService(
        SgvtiDbContext localDb,
        ExternalPostgresDbContext postgresDb,
        ILogger<TurnoIntegradoService> logger)
    {
        _localDb = localDb;
        _postgresDb = postgresDb;
        _logger = logger;
    }

    public async Task<bool> ValidarFuncionarioExistenteAsync(string username)
    {
        // Consulta directa a la tabla 'usuarios' de la base de datos PostgreSQL externa
        return await _postgresDb.Usuarios
            .AnyAsync(u => u.Usuario == username && u.Activo == true);
    }

    public async Task<IReadOnlyList<string>> ObtenerSalasOficialesAsync()
    {
        // Obtiene las salas configuradas en el sistema institucional existente
        return await _postgresDb.Salas
            .Where(s => s.Activa == true)
            .Select(s => s.Nombre)
            .ToListAsync();
    }
}
```

---
*Manual generado para el proyecto SGVTI. Desarrollado y configurado bajo estándares de Arquitectura y DevOps de nivel de producción.*


