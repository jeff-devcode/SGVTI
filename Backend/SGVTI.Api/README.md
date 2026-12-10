# SGVTI Backend — Manual de Arquitectura, Despliegue y Operaciones

> **Sistema de Registro y Control de Visitantes y Turnos de Atención (SGVTI)**  
> **Versión:** 2.0.0 (Clean Architecture — Producción)  
> **Framework:** ASP.NET Core (.NET 10)  
> **Especificación API:** OpenAPI 3.1.0 (Scalar API Reference & Swagger UI)  
> **Persistencia:** Entity Framework Core (Agnóstica de motor — Mapeo estructural 1:1 sobre PostgreSQL)  
> **Seguridad:** JWT Bearer Token + Hashing PBKDF2-HMAC-SHA256 (100.000 iteraciones)  
> **Servidor Destino:** Ubuntu 24.04.5 LTS (Kestrel + Nginx Reverse Proxy)

---

## Tabla de Contenidos

1. [Visión General del Sistema](#1-visión-general-del-sistema)
2. [Arquitectura de Software (Clean Architecture)](#2-arquitectura-de-software-clean-architecture)
3. [Modelo de Dominio y Mapeo Estructural (9 Tablas)](#3-modelo-de-dominio-y-mapeo-estructural-9-tablas)
4. [Regla de Oro de Base de Datos (Cero Modificaciones)](#4-regla-de-oro-de-base-de-datos-cero-modificaciones)
5. [Seguridad, Autenticación y Hashing de Contraseñas](#5-seguridad-autenticación-y-hashing-de-contraseñas)
6. [Documentación Interactiva (OpenAPI 3.1.0, Scalar y Swagger)](#6-documentación-interactiva-openapi-310-scalar-y-swagger)
7. [Catálogo de Endpoints REST](#7-catálogo-de-endpoints-rest)
8. [Automatización con Makefile](#8-automatización-con-makefile)
9. [Guía de Despliegue en Ubuntu 24.04 LTS (Systemd + Nginx)](#9-guía-de-despliegue-en-ubuntu-2404-lts-systemd--nginx)
10. [Matriz de Solución de Problemas (Troubleshooting)](#10-matriz-de-solución-de-problemas-troubleshooting)

---

## 1. Visión General del Sistema

El backend de **SGVTI** es una API REST empresarial de alto rendimiento diseñada para registrar, canalizar y auditar el flujo de atención a ciudadanos en las sedes de las Inspectorías del Trabajo.

### Capacidades Principales:
* **Control de Identidad y Acceso**: Autenticación centralizada mediante tokens JWT con roles (`Administrador`, `Operador`, `Supervisor`) y taquillas asignadas.
* **Recepción y Registro de Visitantes**: Alta y verificación instantánea de ciudadanos mediante cédula de identidad y nacionalidad.
* **Gestión de Visitas y Colas de Turnos**: Asociación de visitantes a tipos de atención específicos y generación de turnos en salas correspondientes.
* **Ciclo de Vida Completo del Turno**:
  * Emisión en cola de espera.
  * Llamado en pantalla y módulo operativo.
  * Atención efectiva en taquilla.
  * Finalización, inasistencia (`NoPresentado`) o cancelación.
* **Auditoría e Historial de Eventos**: Registro cronológico inmutable (`historial_turnos`) de cada cambio de estado, asociando funcionario, acción y marca de tiempo.
* **Pantalla Pública Segura**: Proyección anónima para monitores de salas de espera que no expone datos personales sensibles de los visitantes.

---

## 2. Arquitectura de Software (Clean Architecture)

El backend está estructurado estrictamente bajo los principios de **Clean Architecture**, asegurando que el dominio y las reglas de negocio sean completamente independientes de los motores de base de datos, frameworks o protocolos de comunicación.

```
Backend/
├── SGVTI.slnx                      # Solución .NET 10 (4 proyectos)
├── 📁 SGVTI.Domain                  # Núcleo: entidades y contratos, sin dependencias externas
│   ├── 📁 Abstractions             # Contratos transversales del dominio
│   │   └── IAuditableEntity.cs     # Contrato base de auditoría automática
│   ├── 📁 Common                   # Reglas y utilidades del dominio
│   │   ├── CaracasTime.cs
│   │   └── ReglaNegocioException.cs
│   └── 📁 Entities                 # Modelos del dominio SGVTI (11 entidades)
│       ├── EstadoTurno.cs
│       ├── Funcionario.cs
│       ├── FuncionarioPreguntaSeguridad.cs
│       ├── HistorialTurno.cs
│       ├── PreguntaSeguridad.cs
│       ├── Rol.cs
│       ├── Sala.cs
│       ├── TipoAtencion.cs
│       ├── Turno.cs
│       ├── Visita.cs
│       └── Visitante.cs
├── 📁 SGVTI.Application             # Reglas de negocio y casos de uso (solo depende del dominio)
│   ├── 📁 Abstractions             # Puertos: ICacheService, IClock, ITransactionManager, IDefaultPasswordProvider
│   ├── 📁 Config                   # Configuraciones tipadas (SaimeSettings)
│   ├── 📁 DTOs                     # Data Transfer Objects agrupados por módulo
│   │   ├── 📁 Auth                 # Contratos de login, registro y respuesta JWT
│   │   ├── 📁 Common               # Envolturas genéricas (ApiResponse)
│   │   ├── 📁 EstadosTurno         # DTOs de estados de turno
│   │   ├── 📁 Funcionarios         # DTOs de gestión de funcionarios
│   │   ├── 📁 Profile              # DTOs de perfil y cambio de contraseña
│   │   ├── 📁 Roles                # DTOs de roles institucionales
│   │   ├── 📁 Salas                # DTOs de salas de atención
│   │   ├── 📁 Saime                # DTOs de consulta de cédula
│   │   ├── 📁 TiposAtencion        # DTOs de tipos de trámite
│   │   ├── 📁 Turnos               # DTOs de colas, atención y pantalla pública
│   │   ├── 📁 Visitantes           # DTOs de ciudadanos visitantes
│   │   └── 📁 Visitas              # DTOs de registro de ingresos/visitas
│   └── 📁 UseCases                 # Lógica de aplicación e interfaces de servicio
│       ├── 📁 Auth                 # AuthService, PasswordRecoveryService y puertos
│       ├── 📁 EstadosTurno         # EstadoTurnoService
│       ├── 📁 Funcionarios         # FuncionarioService
│       ├── 📁 PreguntasSeguridad   # Servicios de preguntas de seguridad
│       ├── 📁 Profile              # ProfileService
│       ├── 📁 Roles                # RolService
│       ├── 📁 Saime                # ISaimeService (puerto de salida)
│       ├── 📁 Salas                # SalaService
│       ├── 📁 TiposAtencion        # TipoAtencionService
│       ├── 📁 Turnos               # TurnoService
│       ├── 📁 Visitantes           # VisitanteService
│       └── 📁 Visitas              # VisitaService
├── 📁 SGVTI.Infrastructure         # Adaptadores de infraestructura
│   ├── 📁 Caching                  # MemoryCacheService (ICacheService)
│   ├── 📁 ExternalServices         # SaimeService (adaptador HTTP)
│   ├── 📁 Migrations               # Documentación y políticas de mapeo existente
│   │   └── README.md
│   ├── 📁 Persistence              # Contexto central EF Core y transacciones
│   │   ├── ApplicationDbContext.cs
│   │   └── EfTransactionManager.cs
│   ├── 📁 Repositories             # Repositorios de acceso a datos
│   ├── 📁 Security                 # JwtTokenService, PasswordHashService, proveedor de contraseña
│   ├── 📁 Time                     # SystemClock (IClock)
│   └── DependencyInjection.cs      # AddInfrastructure(configuration)
└── 📁 SGVTI.Api                    # Capa de presentación y composition root
    ├── 📁 WebApi                   # Endpoints, middleware, SignalR y servicios
    │   ├── 📁 Endpoints            # Controladores REST API
    │   ├── 📁 Middleware           # Filtros globales y autenticación
    │   ├── 📁 Realtime             # Hubs y notificadores SignalR
    │   └── 📁 Services             # CurrentUserService
    ├── Program.cs                  # Composition Root (Inyección de dependencias y pipeline)
    ├── DocumentationExtensions.cs  # Configuración modular OpenAPI 3.1, Swagger y Scalar
    ├── appsettings.json            # Configuración de producción
    ├── appsettings.Development.json# Configuración de desarrollo local
    ├── Makefile                    # Automatización de tareas DevOps y despliegue
    └── SGVTI.Api.csproj            # Definición de dependencias y compilación .NET 10
```

---

## 3. Modelo de Dominio y Mapeo Estructural (11 Tablas)

El contexto `ApplicationDbContext` mapea de manera exacta y sin modificaciones las 11 tablas preexistentes del esquema **`sgvti`** en PostgreSQL:

| Entidad C# | Tabla en BD | Descripción |
| :--- | :--- | :--- |
| **`Rol`** | `sgvti.roles` | Perfiles de usuario en el sistema (`Administrador`, `Operador`, etc.). |
| **`Sala`** | `sgvti.salas` | Espacios físicos o taquillas de atención al público. |
| **`TipoAtencion`** | `sgvti.tipos_atencion` | Motivos seleccionables asociados a una Sala (ej. Reclamos, Calidad de Testigos). |
| **`EstadoTurno`** | `sgvti.estados_turno` | Estados del flujo de turnos (`En Espera`, `Llamado`, `Atendido`, etc.). |
| **`Funcionario`** | `sgvti.funcionarios` | Usuarios operativos e inspectores (cédula, contraseña hash, rol y sala). |
| **`Visitante`** | `sgvti.visitantes` | Ciudadanos que acuden a la sede (nacionalidad, cédula, nombres, contacto). |
| **`Visita`** | `sgvti.visitas` | Ingreso registrado de un visitante para un trámite con un receptor inicial. |
| **`Turno`** | `sgvti.turnos` | Ticket de atención en cola con número diario, sala asignada y estado. |
| **`HistorialTurno`** | `sgvti.historial_turnos` | Bitácora de trazabilidad inmutable de cada acción sobre un turno. |
| **`PreguntaSeguridad`** | `sgvti.preguntas_seg` | Catálogo maestro de preguntas de seguridad para recuperación de contraseña. |
| **`FuncionarioPreguntaSeguridad`** | `sgvti.funcionario_pseguridad` | Respuestas de preguntas de seguridad asignadas a cada funcionario. |

### Contrato de Auditoría (`IAuditableEntity`)
Todas las entidades del dominio implementan `IAuditableEntity`, asegurando el seguimiento uniforme de:
* `NusuarioCreacion` y `DfechaCreacion`
* `NusuarioActualizacion` y `DfechaActualizacion`

El motivo **Calidad de Testigos** genera siempre un turno prioritario. Los administradores pueden reasignar turnos en espera o llamados a otra sala y establecer su prioridad mediante `PUT /Turnos/{id}/reasignar-atencion`; una reasignación de un turno llamado lo devuelve a la cola de espera de la sala destino.

Para registrar inicialmente **Calidad de Testigos** en la sala existente de Reclamos y asegurar el estado de catálogo **Transferido**, ejecutar una vez `Backend/scripts/actualizar-motivo-calidad-testigos.sql` contra PostgreSQL. El script es idempotente y solo actualiza datos del catálogo, sin modificar el esquema.

---

## 4. Regla de Oro de Base de Datos (Cero Modificaciones)

> [!IMPORTANT]
> **POLÍTICA ESTRICTA DE OPERACIÓN EN BASE DE DATOS:**
> 1. **Prohibido Alterar la Base de Datos**: No se ejecutan comandos DDL (`CREATE TABLE`, `ALTER TABLE`, `DROP TABLE`).
> 2. **Prohibido `EnsureCreated()` y `Migrate()`**: El arranque de la aplicación no ejecuta migraciones automáticas ni modifica la estructura existente en PostgreSQL.
> 3. **Mapeo Estructural Exclusivo**: Entity Framework Core está configurado exclusivamente como herramienta ORM para consultar y persistir sobre el esquema predefinido `sgvti`.

---

## 5. Seguridad, Autenticación y Hashing de Contraseñas

### 5.1 Autenticación JWT Bearer
* Las solicitudes autenticadas deben incluir el encabezado HTTP:
  ```http
  Authorization: Bearer <token_jwt>
  ```
* El token transporta claims estándar: `nameid` (ID funcionario), `cedula`, `nombre`, `unique_name`, `role`, `salaId` y tiempo de expiración.
* Middleware dedicado: `JwtAuthenticationMiddleware` valida el token y construye el `ClaimsPrincipal` en cada petición.

### 5.2 Hashing de Contraseñas (PBKDF2-HMAC-SHA256)
El componente `PasswordHashService` utiliza `PasswordHasher<Funcionario>` de ASP.NET Core Identity:
* **Algoritmo de emisión**: **PBKDF2 con HMAC-SHA256**.
* **Iteraciones**: **100.000 rondas** por defecto.
* **Salting**: Sal aleatoria de 128 bits generada por hardware criptográfico por cada usuario.
* **Compatibilidad Multi-Nivel**:
  1. *Nivel 1*: Verificación estándar PBKDF2 Identity V3.
  2. *Nivel 2*: Fallback para hashes SHA-256 en mayúsculas o minúsculas de sistemas heredados.
  3. *Nivel 3*: Fallback para credenciales de prueba preexistentes.

---

## 6. Documentación Interactiva (OpenAPI 3.1.0, Scalar y Swagger)

El backend expone documentación interactiva bajo el prefijo configurable `/sgvti/api`:

* **Subruta Base**: `/sgvti/api`
* **Especificación OpenAPI 3.1.0 (JSON)**: `http://172.17.1.83/sgvti/api/openapi/v1.json`
* **Scalar API Reference (Recomendado)**: `http://172.17.1.83/sgvti/api/scalar/v1`
* **Swagger UI Clásico**: `http://172.17.1.83/sgvti/api/swagger`
* **Redirección Raíz**: Al ingresar a `http://172.17.1.83/sgvti/api` el servidor redirige automáticamente a la interfaz interactiva de Scalar.

---

## 7. Catálogo de Endpoints REST

Todas las rutas operan bajo el prefijo base `/sgvti/api`:

### Autenticación y Perfil
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `POST` | `/auth/register` | Registro de un nuevo funcionario con clave hasheada. |
| `POST` | `/auth/login` | Inicio de sesión (Cédula + Password) y retorno de Token JWT. |
| `POST` | `/auth/recuperacion/preguntas` | Devuelve 2 preguntas de seguridad aleatorias para recuperar la contraseña (público). |
| `POST` | `/auth/recuperacion/validar` | Valida las 2 respuestas y emite un token temporal para el cambio (público, bloqueo tras 5 intentos fallidos). |
| `POST` | `/auth/recuperacion/restablecer` | Restablece la contraseña usando el token temporal (público). |
| `GET` | `/profile` | Datos del funcionario autenticado (requiere JWT). |
| `PUT` | `/profile/change-password` | Cambio de contraseña del funcionario en sesión. |

### Catálogos del Dominio
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/roles` | Lista todos los roles disponibles. |
| `GET` | `/roles/{id}` | Detalle de un rol por ID. |
| `POST` | `/roles` | Crea un nuevo rol. |
| `PUT` | `/roles/{id}` | Actualiza un rol existente. |
| `GET` | `/salas` | Lista las salas activas. |
| `GET` | `/salas/{id}` | Detalle de una sala. |
| `POST` | `/salas` | Crea una sala. |
| `PUT` | `/salas/{id}` | Actualiza una sala. |
| `DELETE` | `/salas/{id}` | Desactiva una sala (borrado lógico). |
| `GET` | `/tiposatencion` | Lista los tipos de atención disponibles. |
| `GET` | `/tiposatencion/{id}` | Detalle de un tipo de trámite. |
| `POST` | `/tiposatencion` | Registra un tipo de trámite. |
| `PUT` | `/tiposatencion/{id}` | Modifica un tipo de trámite. |
| `GET` | `/estadosturno` | Lista los estados posibles de un turno. |
| `GET` | `/estadosturno/{id}` | Detalle de un estado de turno. |
| `POST` | `/estadosturno` | Crea un nuevo estado de turno. |
| `PUT` | `/estadosturno/{id}` | Modifica un estado de turno. |

### Funcionarios
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/funcionarios` | Lista funcionarios (filtro opcional por estado activo). |
| `GET` | `/funcionarios/{id}` | Consulta funcionario por ID. |
| `GET` | `/funcionarios/cedula/{nacionalidad}/{cedula}` | Consulta funcionario por cédula. |
| `POST` | `/funcionarios` | Crea un funcionario. |
| `PUT` | `/funcionarios/{id}` | Actualiza datos de un funcionario. |
| `POST` / `PUT` | `/funcionarios/{id}/reset-password` | Restablece la contraseña a la clave por defecto (`Trabajo*2026`). Exclusivo para rol **Administrador**. |

### Visitantes y Visitas
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/visitantes` | Consulta y búsqueda de visitantes por nombre o documento. |
| `GET` | `/visitantes/{id}` | Detalle de visitante por ID. |
| `GET` | `/visitantes/cedula/{nacionalidad}/{cedula}` | Consulta visitante por cédula. |
| `POST` | `/visitantes` | Registra un nuevo visitante. |
| `PUT` | `/visitantes/{id}` | Actualiza los datos de un visitante. |
| `GET` | `/visitas/{id}` | Detalle de una visita con datos de visitante y trámite. |
| `GET` | `/visitas/visitante/{visitanteId}` | Historial de visitas de un ciudadano. |
| `POST` | `/visitas` | Registra el ingreso de un visitante con trámite y receptor. |

### Preguntas de Seguridad (Catálogo Maestro)
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/preguntasseguridad` | Lista preguntas maestras (filtro opcional por `soloActivas`). |
| `GET` | `/preguntasseguridad/{id}` | Consulta una pregunta de seguridad por ID. |
| `POST` | `/preguntasseguridad` | Crea una nueva pregunta maestra (**Solo Administradores**). |
| `PUT` | `/preguntasseguridad/{id}` | Modifica una pregunta maestra (**Solo Administradores**). |
| `PATCH` | `/preguntasseguridad/{id}/estado` | Habilita o deshabilita una pregunta maestra (**Solo Administradores**). |
| `DELETE` | `/preguntasseguridad/{id}` | Desactiva (soft-delete) una pregunta maestra (**Solo Administradores**). |

### Asignación de Seguridad del Funcionario
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/seguridad/estado` | Verifica si el funcionario tiene preguntas configuradas o debe configurarlas. |
| `GET` | `/seguridad/mis-preguntas` | Lista las preguntas configuradas del funcionario logueado (sin exponer respuestas). |
| `POST` | `/seguridad/mis-preguntas` | Registra/actualiza el lote de preguntas (máx 6, único). |
| `POST` | `/seguridad/validar-respuesta` | Valida una respuesta de seguridad en flujos de recuperación. |

### Turnos y Pantalla Pública
| Método | Endpoint | Descripción |
| :--- | :--- | :--- |
| `GET` | `/turnos` | Turnos del día filtrados por fecha, sala o estado. |
| `GET` | `/turnos/{id}` | Detalle integral de un turno e historial asociado. |
| `GET` | `/turnos/cola-espera` | Turnos en espera activa por sala (excluye llamados y en atención). |
| `GET` | `/turnos/pantalla-publica` | Feed anónimo de turnos para pantallas de TV. |
| `GET` | `/turnos/resumen-diario` | Resumen cuantitativo de turnos emitidos y atendidos en el día. |
| `POST` | `/turnos` | Emite un turno asignando número correlativo diario. |
| `PUT` | `/turnos/{id}/llamar` | Realiza el llamado al ciudadano en taquilla. |
| `PUT` | `/turnos/{id}/iniciar` | Inicia la atención en taquilla. |
| `PUT` | `/turnos/{id}/finalizar` | Finaliza la atención del turno. |
| `PUT` | `/turnos/{id}/no-presentado` | Registra inasistencia del ciudadano tras el llamado. |
| `PUT` | `/turnos/{id}/cancelar` | Cancela el turno en cola. |
| `PUT` | `/turnos/{id}/reasignar-atencion` | Transfiere el turno a otra sala con un motivo destino y crea un turno nuevo (**Solo Administradores**). |

---

## 8. Automatización con Makefile

El backend dispone de un `Makefile` profesional para agilizar las operaciones de desarrollo y despliegue:

```bash
# Ver catálogo de comandos disponibles
make help

# Compilación y verificación rápida local
make build           # Compila en Debug
make build-release   # Compila en Release
make check           # Verifica compilación completa de la solución
make run             # Ejecuta localmente con dotnet run

# Despliegue Remoto Automatizado
make deploy          # Compila Release, publica y sincroniza por rsync al servidor

# Gestión del Servicio Remoto (vía SSH)
make status          # Estado del servicio systemd
make logs            # Logs en tiempo real (journalctl -f)
make restart         # Reinicia el backend
make stop            # Detiene el servicio
make start           # Inicia el servicio

# Diagnóstico y Verificación
make verify          # Diagnóstico completo de Systemd, Kestrel y Nginx
make health          # Prueba de conectividad directa al endpoint /salas
make scalar          # Muestra URL de Scalar API Reference
make swagger         # Muestra URL de Swagger UI
```

---

## 9. Guía de Despliegue en Ubuntu 24.04 LTS (Systemd + Nginx)

### 9.1 Compilación de Producción
```bash
cd /var/www/html/SGVTI/Backend/SGVTI.Api
dotnet publish SGVTI.Api.csproj -c Release -o /var/www/html/SGVTI/Backend/publish --no-self-contained
```

### 9.2 Servicio Systemd (`/etc/systemd/system/sgvti-backend.service`)
```ini
[Unit]
Description=SGVTI Backend API (.NET 10 Clean Architecture)
After=network.target

[Service]
WorkingDirectory=/var/www/html/SGVTI/Backend/publish
ExecStart=/usr/bin/dotnet /var/www/html/SGVTI/Backend/publish/SGVTI.Api.dll
Restart=always
RestartSec=10
KillSignal=SIGINT
SyslogIdentifier=sgvti-backend
User=www-data
Environment=ASPNETCORE_ENVIRONMENT=Production
Environment=DOTNET_PRINT_TELEMETRY_MESSAGE=false
Environment=ASPNETCORE_URLS=http://127.0.0.1:5000

[Install]
WantedBy=multi-user.target
```

Habilitar e iniciar:
```bash
sudo systemctl daemon-reload
sudo systemctl enable sgvti-backend
sudo systemctl restart sgvti-backend
sudo systemctl status sgvti-backend
```

### 9.3 Configuración en Nginx (Bloque de API)
```nginx
location /sgvti/api {
    proxy_pass         http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header   Upgrade $http_upgrade;
    proxy_set_header   Connection keep-alive;
    proxy_set_header   Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header   X-Forwarded-Proto $scheme;
    proxy_set_header   X-Forwarded-Host $host;
}
```

---

## 10. Matriz de Solución de Problemas (Troubleshooting)

| Síntoma | Causa Frecuente | Solución Inmediata |
| :--- | :--- | :--- |
| **Error `RestoreTask` / Mutex en Linux** | El entorno carece de acceso a `/run/user/1000`. | Ejecutar con `XDG_RUNTIME_DIR=/tmp dotnet build` (incluido en `Makefile`). |
| **Error 401 Unauthorized en Endpoints** | El token JWT no fue enviado o ha expirado. | Obtener un token nuevo en `/auth/login` y enviar `Authorization: Bearer <token>`. |
| **Scalar / Swagger muestran 404** | Falta el prefijo `/sgvti/api` o proxy mal enrutado. | Acceder a `/sgvti/api/scalar/v1` o `/sgvti/api/swagger`. |
| **Error de conexión a PostgreSQL** | IP o credenciales inaccesibles en `appsettings.json`. | Verificar conectividad a `Host=10.46.1.93;Port=5432;Database=minpptrassi` con `pg_isready` o `nc -zv 10.46.1.93 5432`. |
| **Servicio caído tras reiniciar Ubuntu** | El servicio systemd no estaba habilitado en el arranque. | Ejecutar `sudo systemctl enable sgvti-backend`. |
