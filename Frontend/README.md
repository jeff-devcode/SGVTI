# SRCV / SGVTI — Frontend Angular

Aplicación web del **Sistema de Registro y Control de Visitantes y Turnos (SRCV/SGVTI)**. Está construida con **Angular 20** en modo standalone, **PrimeNG**, **Tailwind CSS v4** y una arquitectura organizada por capas (`core`, `shared`, `layout`, `features`).

El frontend cubre:

- Autenticación de funcionarios y cambio obligatorio de contraseña temporal.
- Panel principal con indicadores y resumen diario.
- Registro de visitantes, visitas y emisión de turnos.
- Control de solicitudes y flujo de atención (FIFO, llamados, atención y finalización).
- Monitor público/operativo de salas y turnos.
- Gestión de usuarios, roles y salas.
- Tema claro por defecto y modo oscuro opcional persistente.

---

## 1. Stack tecnológico

| Componente | Versión / herramienta |
| --- | --- |
| Framework | Angular 20 (standalone components + signals) |
| UI | PrimeNG 20 + PrimeIcons |
| Estilos | Tailwind CSS v4 + `tailwindcss-primeui` |
| Estado | Signals y servicios con `providedIn: 'root'` |
| HTTP | `HttpClient` con interceptor JWT funcional |
| Formularios | Reactive Forms y `ngModel` según el caso |
| Build | Angular CLI (`@angular-devkit/build-angular:application`) |
| Lenguaje | TypeScript 5.8 con `strict: true` |
| Pruebas | Karma + Jasmine |

### Requisitos

- Node.js **20.19+** o **22.12+** (recomendado 22 LTS).
- npm 10+.
- No se requiere Angular CLI global: se usa la versión local del proyecto.

---

## 2. Inicio rápido

```bash
# 1. Instalar dependencias
npm install

# 2. Levantar el servidor de desarrollo
npm start
```

La aplicación queda disponible en `http://localhost:4200`.

La URL del backend se configura en los archivos de entorno descritos en la
sección 3.

---

## 3. Configuración de entornos

La URL base de la API se define en los archivos de entorno de Angular:

| Archivo | Modo | Valor actual de `apiUrl` |
| --- | --- | --- |
| `src/environments/environment.development.ts` | Desarrollo | `http://172.17.1.83/sgvti/api` |
| `src/environments/environment.ts` | Producción | `http://172.17.1.83/sgvti/api` |

Contenido de cada archivo:

```ts
// environment.development.ts
export const environment = {
    production: false,
    apiUrl: 'http://172.17.1.83/sgvti/api'
};
```

```ts
// environment.ts
export const environment = {
    production: true,
    apiUrl: 'http://172.17.1.83/sgvti/api'
};
```

`angular.json` reemplaza `environment.ts` por `environment.development.ts`
cuando se compila o sirve con la configuración `development`:

```json
"fileReplacements": [
    {
        "replace": "src/environments/environment.ts",
        "with": "src/environments/environment.development.ts"
    }
]
```

Todos los servicios consumen la URL de forma centralizada:

```ts
import { environment } from '@/environments/environment';

private readonly baseUrl = environment.apiUrl;
```

### Cambiar la URL del backend

1. Edita `apiUrl` en `environment.development.ts` (desarrollo) y/o
   `environment.ts` (producción).
2. Reinicia `npm start` o vuelve a ejecutar `npm run build`.

> **Nota:** en una aplicación Angular la URL base termina formando parte del
> bundle que descarga el navegador. Si más adelante se necesita evitar que el
> host real quede escrito en el repositorio, se puede volver a introducir un
> mecanismo de variables de entorno en tiempo de build.

---

## 4. Scripts npm

| Script | Descripción |
| --- | --- |
| `npm start` | Levanta `ng serve` en `http://localhost:4200`. |
| `npm run build` | Compila en modo producción en `dist/sakai-ng/browser`. |
| `npm run watch` | Recompila en modo desarrollo al detectar cambios. |
| `npm test` | Ejecuta las pruebas unitarias con Karma/Jasmine. |
| `npm run format` | Formatea el código con Prettier. |
| `npm run format:check` | Verifica el formato sin modificar archivos. |
| `npm run desktop:dev` | Compila y abre la app de escritorio (Electron). |
| `npm run desktop:kiosk` | Abre el monitor de salas a pantalla completa (kiosco). |
| `npm run desktop:build` | Genera el instalador y el portable de Windows en `release/`. |

Para compilar con la configuración de desarrollo sin levantar el servidor:

```bash
npx ng build --configuration development
```

---

## 5. Estructura del proyecto

```text
Frontend/
├── docs/
│   └── openapi.json                 # Contrato de la API
├── public/                          # Assets estáticos servidos tal cual
├── src/
│   ├── app/
│   │   ├── core/
│   │   │   ├── auth/                # Sesión, permisos y guards
│   │   │   ├── http/                # Interceptor JWT y manejo de errores
│   │   │   ├── models/              # DTOs por dominio (fuente única)
│   │   │   └── services/            # Servicios HTTP por dominio
│   │   ├── features/
│   │   │   ├── auth/                # Login y cambio de contraseña
│   │   │   ├── dashboard/           # Panel principal
│   │   │   ├── notfound/            # Página 404
│   │   │   ├── salas/               # Salas y espacios
│   │   │   ├── sesiones/            # Gestión de usuarios
│   │   │   ├── solicitudes/         # Registro y control de solicitudes
│   │   │   └── turnos/              # Monitor de salas y turnos
│   │   ├── layout/                  # Topbar, sidebar, menú y footer
│   │   ├── shared/
│   │   │   └── components/          # PageHeader, ticket, modal de contraseña
│   │   ├── app.component.ts|html
│   │   ├── app.config.ts
│   │   └── app.routes.ts
│   ├── environments/
│   │   ├── environment.ts           # Configuración de producción
│   │   └── environment.development.ts # Configuración de desarrollo
│   ├── assets/
│   │   ├── layout/                  # Estilos base del layout
│   │   ├── styles.scss              # Estilos globales
│   │   └── tailwind.css             # Configuración de Tailwind v4
│   ├── index.html
│   └── main.ts
├── angular.json
├── proxy.conf.json                  # Proxy del servidor de desarrollo
└── package.json
```

Cada componente mantiene su template en un archivo `.html` co-localizado y usa
`templateUrl`. Los archivos `.ts` quedan enfocados en la lógica.

### Alias de importación

El alias `@/*` apunta a `src/app/*`:

```ts
import { AuthService } from '@/core/auth/auth.service';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';
```

Úsalo para imports entre carpetas. Los imports dentro de una misma feature pueden
seguir siendo relativos.

---

## 6. Arquitectura

### `core/`

Contiene la lógica transversal y sin dependencias de vistas:

- **`auth/`**: `AuthService` (login, sesión, cambio de contraseña), `PermissionService` (roles y acciones) y `role.guard.ts` (`authGuard`, `roleGuard`).
- **`http/`**: `jwt.interceptor.ts` agrega el token y limpia la sesión ante `401`; `error.util.ts` traduce `ProblemDetails` (RFC 7807) a mensajes legibles.
- **`models/`**: DTOs por dominio. Es la única fuente de verdad para tipos de la API.
- **`services/`**: un servicio por dominio (`TurnosService`, `VisitantesService`, `CatalogosService`, `SalasService`, `FuncionariosService`, `RolesService`).

### `features/`

Cada módulo funcional tiene su carpeta. Los componentes separan su template en
un archivo `.html` y consumen servicios de dominio.

### `shared/`

Componentes reutilizables sin lógica de negocio:

- `PageHeaderComponent`: card de título, subtítulo, icono y acciones.
- `PasswordChangeModalComponent`: aviso bloqueante de contraseña temporal.
- `SgvtiTicketDialogComponent`: comprobante imprimible de turno.

### `layout/`

Estructura visual persistente: topbar, sidebar, menú, footer y servicio de layout
(tema claro/oscuro, menú móvil, etc.).

### Reglas de diseño

- Los servicios devuelven `Observable`; el componente decide cuándo suscribirse.
- No se guardan datos demo en el código de producción.
- Los permisos se consultan con `PermissionService.can(...)` o `hasRole(...)`.
- Los modelos no se duplican entre features.
- Los templates viven en `.html`; los `.ts` quedan enfocados en lógica.

---

## 7. Rutas principales

| Ruta | Componente / módulo | Acceso |
| --- | --- | --- |
| `/sgvti/login` | Login | Público |
| `/sgvti/dashboard` | Panel principal | Autenticado |
| `/sgvti/cambiar-contrasena` | Cambio de contraseña | Autenticado |
| `/sgvti/solicitudes/nueva` | Nueva solicitud | Administrador, Receptor |
| `/sgvti/solicitudes` | Control de solicitudes | Administrador, Coordinador, Funcionario |
| `/sgvti/turnos` | Monitor de salas | Administrador, Coordinador, Receptor |
| `/sgvti/sesiones` | Gestión de usuarios | Administrador, Coordinador |
| `/sgvti/salas` | Salas y espacios | Administrador, Coordinador |
| `/sgvti/visitantes` | Redirección a `/sgvti/sesiones` | — |
| `/sgvti/administrador-sesiones` | Redirección a `/sgvti/sesiones` | — |
| `**` | Página 404 | Público |

Las rutas de features usan `loadComponent`/`loadChildren` para mantener el bundle
inicial pequeño.

---

## 8. Roles y permisos

La autorización se centraliza en `PermissionService`.

| Acción | Administrador | Coordinador | Funcionario | Receptor |
| --- | :---: | :---: | :---: | :---: |
| Gestionar usuarios | ✅ | ✅ (con restricciones) | ❌ | ❌ |
| Gestionar salas | ✅ | ❌ | ❌ | ❌ |
| Ver todas las salas | ✅ | ✅ | ❌ | ❌ |
| Crear solicitudes | ✅ | ❌ | ❌ | ✅ |
| Control de solicitudes | ✅ | ✅ | ✅ | ❌ |
| Llamar / atender turnos | ✅ | ❌ | ✅ | ❌ |
| Ver monitores | ✅ | ✅ | ✅ | ✅ |

Reglas adicionales:

- El **Coordinador** no puede editar ni inhabilitar cuentas de Administrador ni su propia cuenta.
- El rol **Funcionario** requiere una sala asignada.
- El rol **Receptor** no maneja sala (`salaId = null`).

---

## 9. Flujos funcionales destacados

### Autenticación y contraseña temporal

1. El usuario inicia sesión con cédula, nacionalidad y contraseña.
2. Si la contraseña usada es la temporal (`Trabajo*2026`), `AuthService` marca la sesión con `mustChangePassword`.
3. Al entrar al layout autenticado se muestra un modal bloqueante que obliga a cambiar la contraseña.
4. El botón del modal navega a `/sgvti/cambiar-contrasena`.
5. Al completar el cambio, la marca se elimina y el modal desaparece.

### Registro de solicitudes

1. Se busca al visitante por cédula.
2. Si existe, se reutilizan sus datos; si no, se registra.
3. Se crea la visita y el turno asociado a la sala.
4. Se muestra el comprobante imprimible del turno.

### Control de solicitudes

- Orden FIFO para llamar al siguiente visitante.
- Regla de máximo 3 llamados por turno.
- Estados: `EnEspera`, `Llamado`, `EnAtencion`, `Atendido`, `NoPresentado`, `Cancelado`.
- El funcionario solo opera los turnos de su sala asignada.

### Monitor de salas

- Muestra turnos llamados, en atención y cola por sala.
- Se actualiza periódicamente.
- En modo claro el reloj usa texto oscuro; en modo oscuro usa texto claro.

---

## 10. Tema claro y modo oscuro

- El **tema claro es el predeterminado**.
- El modo oscuro solo se activa si el usuario lo elige explícitamente con el botón de la topbar.
- La preferencia se guarda en `localStorage` con la clave `sgvti_dark_theme`.
- Un script en `index.html` aplica el tema antes de cargar Angular para evitar el destello inicial.
- PrimeNG y Tailwind comparten el selector `.app-dark`.

Para restablecer el tema claro:

```js
localStorage.removeItem('sgvti_dark_theme');
location.reload();
```

---

## 11. Proxy de desarrollo

`proxy.conf.json` redirige las peticiones que empiezan por `/sgvti/api` al
backend configurado:

```json
{
    "/sgvti/api": {
        "target": "http://172.17.1.83",
        "secure": false,
        "changeOrigin": true,
        "logLevel": "info"
    }
}
```

Con la configuración actual, `environment.development.ts` usa una URL absoluta
(`http://172.17.1.83/sgvti/api`), por lo que el navegador llama directamente al
backend y el proxy no interviene. El proxy se usa cuando `apiUrl` es relativa:

```ts
export const environment = {
    production: false,
    apiUrl: '/sgvti/api'
};
```

En ese caso, `ng serve` reenvía `/sgvti/api` al `target` definido en
`proxy.conf.json`. Si el backend corre en otro host o puerto, actualiza el
`target`.

---

## 12. Build y despliegue

```bash
npm run build
```

Salida:

```text
dist/sakai-ng/browser/
```

Recomendaciones de despliegue de producción:

1. Servir `dist/sakai-ng/browser` con Nginx, Apache o un CDN.
2. Configurar fallback SPA hacia `index.html` para rutas como `/sgvti/dashboard`.
3. Servir la API bajo el mismo dominio mediante reverse proxy si se usa una URL relativa.
4. No cachear `index.html`; los assets con hash sí pueden cachearse.
5. Mantener el backend fuera del servidor web público cuando sea posible.

El repositorio incluye `vercel.json` con el rewrite SPA por si se despliega en Vercel.

### Ejecutable de Windows (Electron)

El frontend también puede distribuirse como aplicación de escritorio para
Windows. La app se sirve desde un servidor local (`http://127.0.0.1:45872`), por
lo que las rutas `/sgvti/...` y SignalR funcionan igual que en el navegador.

```bash
npm run desktop:build
```

Artefactos en `release/`:

- `SRCVI-Instalador-<version>.exe` — instalador con accesos directos.
- `SRCVI-Portable-<version>.exe` — ejecutable único sin instalación.

El detalle (kiosco, impresión, puerto, firma de código) está en
[`electron/README.md`](electron/README.md).

---

## 13. Entorno de desarrollo con PM2 (servidor 172.17.1.83)

Esta sección describe cómo mantener levantado el servidor de desarrollo de Angular
(`ng serve`) en el servidor **172.17.1.83** usando **PM2**. Es una configuración
de desarrollo/QA, no de producción.

### Requisitos en el servidor

- Node.js 20.19+ o 22.12+.
- npm.
- Angular CLI disponible en el `PATH` (se comprueba con `command -v ng`).
- PM2 instalado de forma global:

```bash
npm install -g pm2
```

- Código del proyecto en `/var/www/html/SGVTI/Frontend`.
- Dependencias instaladas (`npm install`).

### Comando de arranque

```bash
pm2 start "ng serve --host 0.0.0.0 --port 4200" --name "sgvti-frontend"
```

| Parámetro | Descripción |
| --- | --- |
| `ng serve` | Levanta el servidor de desarrollo de Angular. |
| `--host 0.0.0.0` | Escucha en todas las interfaces para permitir el acceso por IP. |
| `--port 4200` | Puerto del servidor de desarrollo. |
| `--name "sgvti-frontend"` | Nombre del proceso en PM2. |

> PM2 reutiliza la configuración `development` de `angular.json`, por lo que usa
> `src/environments/environment.development.ts`.

### Primer arranque

```bash
cd /var/www/html/SGVTI/Frontend
npm install
pm2 start "ng serve --host 0.0.0.0 --port 4200" --name "sgvti-frontend"
pm2 status
```

La aplicación queda accesible en:

```text
http://172.17.1.83:4200
```

### Comandos habituales

```bash
pm2 status                        # Estado de los procesos
pm2 logs sgvti-frontend           # Logs en tiempo real
pm2 restart sgvti-frontend        # Reiniciar
pm2 stop sgvti-frontend           # Detener
pm2 delete sgvti-frontend         # Eliminar el proceso de PM2
pm2 save                          # Guardar la lista de procesos
```

### Arranque automático al reiniciar el servidor

```bash
pm2 startup
# Ejecuta el comando que PM2 indique (requiere sudo)
pm2 save
```

### Actualizar el frontend en el servidor

```bash
cd /var/www/html/SGVTI/Frontend
git pull
npm install
pm2 restart sgvti-frontend
```

`ng serve` recompila automáticamente al detectar cambios en el código, pero
conviene reiniciar PM2 después de modificar dependencias, `angular.json` o los
archivos de entorno.

### Si `ng` no está disponible en el `PATH`

Usa la versión local del proyecto mediante `npx`:

```bash
pm2 start "npx ng serve --host 0.0.0.0 --port 4200" --name "sgvti-frontend"
```

O ejecuta el script de npm:

```bash
pm2 start npm --name "sgvti-frontend" -- start -- --host 0.0.0.0 --port 4200
```

### Notas y limitaciones

- `ng serve` incluye recarga en caliente y compilación en memoria; no debe usarse
  como servidor de producción.
- Si el acceso por IP es bloqueado con un error de *host check*, agrega
  `--allowed-hosts=172.17.1.83` o `--disable-host-check` (solo en desarrollo).
- Verifica que el puerto 4200 esté abierto en el firewall del servidor.
- Para producción, usa `npm run build` y sirve `dist/sakai-ng/browser` con Nginx
  o Apache.

---

## 14. Pruebas

```bash
npm test
```

Actualmente existen pruebas base de servicios. Las áreas recomendadas para ampliar
cobertura son:

- `authGuard` y `roleGuard`.
- `PermissionService`.
- `jwt.interceptor` (inyección de token y manejo de 401).
- `TurnosService` y `VisitantesService`.
- Flujo de cambio de contraseña temporal.

---

## 15. Solución de problemas

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| La app llama a una URL incorrecta | `apiUrl` desactualizada | Edita `environment.ts` / `environment.development.ts`. |
| Error CORS | URL absoluta a otro origen | Configura CORS en el backend o usa el proxy con una URL relativa. |
| El modo oscuro aparece activo al entrar | Preferencia guardada | Borra `sgvti_dark_theme` de `localStorage`. |
| El modal de contraseña no aparece | La contraseña usada no es la temporal | Verifica `AuthService.DEFAULT_RESET_PASSWORD` y la clave usada en login. |
| Pantalla en blanco tras desplegar | Falta fallback SPA | Redirige rutas desconocidas a `index.html`. |
| PM2 no permite acceder por IP | Host no permitido por el dev-server | Agrega `--allowed-hosts=172.17.1.83` o `--disable-host-check`. |
| El puerto 4200 está ocupado | Otro proceso lo está usando | Ejecuta `ss -ltnp | grep 4200` y detén el proceso. |
| PM2 no arranca el proyecto | Ruta o dependencias incorrectas | Revisa `pm2 logs sgvti-frontend` y ejecuta `npm install` en la carpeta del proyecto. |

---

## 16. Convenciones de mantenimiento

- Un DTO nuevo va en `core/models/<dominio>.model.ts`.
- Un endpoint nuevo va en el servicio de su dominio, no en un componente.
- Un permiso nuevo se agrega a `ActionPermiso` y a `PermissionService.can()`.
- Los templates nuevos deben ir en `.html` y usar `templateUrl`.
- Los componentes nuevos deben ser standalone e importar solo lo que usan.
- Usa `@/` para imports entre carpetas.
- Ejecuta `npm run build` antes de abrir un PR.
- No subas credenciales ni archivos de configuración sensibles.

---

## 17. Documentación adicional

- [`README-SESIONES.md`](./README-SESIONES.md): detalle del módulo de gestión de usuarios, flujos, reglas de negocio y endpoints.
- [`docs/openapi.json`](./docs/openapi.json): contrato OpenAPI de la API consumida.
- [`sugerencias de mejoras y refactorizacion para el frontend.md`](./sugerencias%20de%20mejoras%20y%20refactorizacion%20para%20el%20frontend.md): diagnóstico y plan de mejora que originó la refactorización.
