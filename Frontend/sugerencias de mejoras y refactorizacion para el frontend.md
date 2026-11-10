# Sugerencias de mejoras y refactorización para el Frontend

> Análisis de estructura del frontend Angular (`/var/www/html/SGVTI/Frontend`).
> Este documento es solo de diagnóstico y recomendación: **no se modificó ningún archivo de la aplicación**.

---

## Veredicto

**No, no está bien estructurado.** Compila y funciona, pero hoy conviven **dos arquitecturas a medio migrar**: una "nueva" (`core/` + `features/`) y otra "vieja" (`pages/sgvti/`), más toda la plantilla **Sakai** original que quedó dentro de `src/`.

La app real es pequeña (login, dashboard, solicitudes, turnos, sesiones, salas), pero arrastra ~9.000 líneas de servicios demo de Sakai y tiene duplicidad de modelos, servicios y reglas de permisos. El build de producción pasa (1.87 MB iniciales, ~356 KB de transferencia), así que no es un problema de "no funciona", sino de **mantenibilidad, duplicidad y deuda técnica**.

---

## Lo que sí está bien

- Angular standalone + `signals` y `computed` en varios servicios.
- `strict: true` en TypeScript.
- `sesiones` sí está lazy-loaded (`loadChildren`).
- Guards funcionales y un interceptor JWT centralizado.
- Uso correcto de PrimeNG + Tailwind v4.
- Ya existe una intención clara de capas: `core/models`, `core/services`, `features/`.
- `utils/error.util.ts` centraliza el manejo de `ProblemDetails` de ASP.NET.

---

## Problemas principales

### 1. Dos arquitecturas conviviendo (el problema más grave)

| Estructura | Qué contiene |
|---|---|
| `src/app/core/` + `src/app/features/sesiones/` | La arquitectura nueva (solo sesiones) |
| `src/app/pages/sgvti/` | Casi toda la app real: login, dashboard, solicitudes, turnos, salas, modelos y `sgvti.service.ts` |
| `src/app/services/`, `guards/`, `interceptors/`, `utils/` | Sueltos en la raíz, fuera de `core/` |
| `src/app/pages/landing`, `auth`, `crud`, `dashboard`, `documentation`, `empty`, `uikit`, `service` | Plantilla Sakai, no enrutada |

Además hay **archivos "puente"** que solo reexportan:

- `core/guards/role.guard.ts` → reexporta `guards/role.guard.ts`
- `core/services/auth.service.ts` → reexporta `services/auth.service.ts`

Resultado: `features/sesiones` importa por los shims y `pages/sgvti` importa directo. Es una migración a medias que se vuelve frágil.

**Solución:** terminar la migración a una sola estructura:

```text
src/app/
├─ core/
│  ├─ auth/            # auth.service, jwt.interceptor, auth.guard, role.guard
│  ├─ http/            # manejo de errores / base URL
│  ├─ models/          # UN único origen de DTOs
│  └─ services/        # funcionarios, salas, roles, turnos, visitantes
├─ shared/             # componentes reutilizables (ticket, badges, tablas)
├─ layout/             # topbar, sidebar, menu, footer
├─ features/
│  ├─ auth/
│  ├─ dashboard/
│  ├─ solicitudes/
│  ├─ turnos/
│  ├─ sesiones/
│  └─ salas/
├─ app.routes.ts
├─ app.config.ts
└─ app.component.ts
```

Nota extra: `app.routes.ts`, `app.config.ts` y `app.component.ts` están en `src/`, no en `src/app/` como es convención en Angular 20. Conviene moverlos.

### 2. Código muerto de Sakai dentro de `src/`

Nada de esto está referenciado desde `app.routes.ts`:

- `pages/landing/**`
- `pages/auth/**` (login/access/error de Sakai)
- `pages/crud/**`
- `pages/dashboard/**`
- `pages/documentation/**`
- `pages/empty/**`
- `pages/uikit/**` (16 demos)
- `pages/service/**` → incluye `customer.service.ts` con **9.057 líneas** y `product.service.ts` con 1.322, solo usados por los demos.
- `pages/pages.routes.ts`, `pages/auth/auth.routes.ts`, `pages/uikit/uikit.routes.ts`

También hay código de la app que ya no se usa:

- `pages/sgvti/visitantes/visitantes.component.ts` (533 líneas): **no está enrutado**, la ruta `visitantes` redirige a `sesiones`. Parece la versión anterior de "Administración de Sesiones".
- `pages/sgvti/auth/login.component.ts_05112026`: archivo de respaldo dentro del proyecto.
- `services/auth.ts`: clase `Auth extends AuthService` que solo usa `auth.spec.ts`.
- `core/services/index.ts` y `core/models/index.ts`: barrels que nadie importa.

### 3. Modelos y servicios duplicados

**Modelos duplicados** entre:

- `core/models/funcionario.model.ts`, `sala.model.ts`, `rol.model.ts`, `auth.model.ts`, `problem-details.model.ts`
- `pages/sgvti/models/sgvti.models.ts`

`LoginDto`, `AuthResponseDto`, `ChangePasswordDto`, `RegisterFuncionarioDto`, `PgFuncionario*`, `PgSala*`, `PgRol*` existen en ambos sitios. Dos fuentes de verdad que se van a desincronizar.

**Servicios duplicados:**

- `pages/sgvti/services/sgvti.service.ts` ya implementa funcionarios, salas, roles y tipos de atención.
- `core/services/funcionarios.service.ts`, `salas.service.ts` y `roles.service.ts` implementan lo mismo otra vez.

Hay que elegir **una** capa de acceso a datos. Mi recomendación: dividir `SgvtiService` por dominio (`TurnosService`, `VisitantesService`, `SolicitudesService`) y eliminar los `core/services` duplicados, o al revés, pero no mantener ambos.

### 4. Doble sistema de permisos y datos demo en producción

Hoy hay dos motores de autorización:

- `services/auth.service.ts`: `canManageUsers()`, `canEditSalas()`, `canCreateSolicitud()`, `canControlSolicitudes()`, `canCallTurno()`, `canViewAllSalas()`
- `services/permission.service.ts`: `hasRole()` y `can('create_solicitud' | 'control_solicitudes' | ...)`

Los guards usan `PermissionService`, pero los componentes y el menú usan `AuthService`. Las reglas ya están inconsistentes: `canControlSolicitudes()` devuelve `true` para cualquier autenticado, mientras que `PermissionService.can('control_solicitudes')` excluye al rol `Receptor`. Esto va a generar bugs de visibilidad.

Además, `auth.service.ts` todavía contiene:

- `FUNCIONARIOS_DEMO` con 4 usuarios hardcodeados.
- `loginComoRol()` y `setUsuarioSesion()`.
- `cargarCatalogoInicial()` que escribe los funcionarios demo en `localStorage`.
- `cargarSesionInicial()` que **devuelve el Administrador demo por defecto aunque no haya sesión**.
- `usuarios` computed solo para compatibilidad con plantillas viejas.

Eso debería salir del código de producción.

También hay un detalle de seguridad: el interceptor lee el token directo de `localStorage` y en un 401 limpia el storage, pero **no limpia los signals de `AuthService`**; la UI puede seguir creyendo que hay sesión hasta recargar.

### 5. Componentes monolíticos con template inline

Hay **56 componentes con `template` inline y 0 archivos `.html`/`.scss`**. Los más grandes:

| Archivo | Líneas |
|---|---|
| `pages/sgvti/solicitudes/control-solicitudes.component.ts` | 868 |
| `pages/sgvti/solicitudes/nueva-solicitud.component.ts` | 765 |
| `features/sesiones/sesion-form/sesion-form.component.ts` | 609 |
| `pages/sgvti/turnos/pantalla-turnos.component.ts` | 562 |
| `features/sesiones/sesiones-list/sesiones-list.component.ts` | 534 |
| `pages/sgvti/visitantes/visitantes.component.ts` | 533 |

Un archivo de 868 líneas con HTML, estilos, formularios, llamadas HTTP y lógica de negocio es muy difícil de revisar y testear.

**Solución:** separar `.ts` / `.html` / `.scss` y dividir en componentes de presentación (tabla, tarjeta, diálogo) + un componente contenedor que orquesta.

### 6. Estado y HTTP mal ubicados

En `SgvtiService`:

- El constructor llama `cargarTodo()` automáticamente: al inyectarlo se disparan 7 peticiones HTTP.
- Muchos métodos hacen `.subscribe()` internamente y devuelven `void` (`cargarTurnos`, `cargarVisitantes`). Eso rompe la composición de RxJS y dificulta testear y manejar errores.
- Un solo servicio (`SgvtiService`) maneja turnos, visitantes, visitas, funcionarios, salas, roles, tipos de atención y estados: es un **god service**.
- Un único `loading` global para todas las operaciones.

Mejor: servicios por dominio, que devuelvan `Observable`, y que el componente (o un store/facade) decida cuándo suscribirse. Alternativamente, usar `httpResource`/signals para lectura.

### 7. Enrutamiento

- Solo `sesiones` es lazy. `dashboard`, `solicitudes`, `turnos` y `salas` se importan de forma eager en `app.routes.ts`, así que todo entra al bundle inicial. Deberían usar `loadComponent`.
- La ruta `administrador-sesiones` está **declarada dos veces**.
- El `authGuard` se aplica al padre y el `roleGuard` de cada hijo vuelve a verificar autenticación.
- `turnos` está descrito como "monitor público", pero está detrás de `authGuard`/`roleGuard`. Hay que decidir si es público o privado.
- `PermissionService.can('view_monitors')` devuelve `true` para todos, lo cual contradice que la ruta esté protegida.

### 8. Entornos y proxy

- `environment.ts` y `environment.development.ts` son **idénticos**, ambos con `production: false` y `apiUrl: localhost:5136`. No hay `fileReplacements` en `angular.json`, así que un build de producción apunta a localhost. Es un riesgo real de despliegue.
- El bloque `"/api": {...}` dentro de `package.json` es un **resto de configuración de proxy** que no va ahí. El proxy de desarrollo debe ir en `angular.json` (`serve.options.proxyConfig`) con un `proxy.conf.json`, o simplemente usar `environment.apiUrl`.
- Hay dos `styles.scss`: `src/styles.scss` (solo un comentario, no se usa) y `src/assets/styles.scss` (el real). Confunde.

### 9. Tooling roto o incompleto

- `eslint.config.js` referencia `@typescript-eslint/*` y `@angular-eslint/*`, que **no están instalados** en `package.json`. Tampoco hay script `lint`. Tal como está, `npx eslint` fallaría.
- Además configura el prefijo de componentes como `p`, pero todos usan `app-`; si se arreglaran las dependencias, el lint fallaría por esa regla.
- Solo hay 2 specs (`auth.spec.ts` y `funcionarios.service.spec.ts`); el primero prueba un wrapper que debería eliminarse.
- El alias `@/*` está configurado en `tsconfig.json`, pero **no se usa**: todo el código usa rutas relativas `../../../`. O se adopta o se quita.
- `package.json` sigue llamándose `sakai-ng`.
- `README.md` sigue siendo el de Sakai.

### 10. UI y assets

- `public/` tiene imágenes pesadas sin usar: `cintillo-ministerio.jpg` (1.3 MB), `login-banner.jpg`, `srcv-cintillo.jpg`, `srcv-login-background.jpg`, `srcv-logo-ministerio.jpeg`. Solo se usan `cintillo-ministerio.png` y `login-background.png` (1 MB).
- `src/assets/demo/**` (incluye el sprite de banderas y `code.scss`) es de la plantilla de demos y se importa globalmente en `styles.scss`.
- `AppConfigurator` (el panel de configuración de tema de Sakai) está visible en el topbar para los usuarios finales.
- `index.html` tiene `lang="en"`; debería ser `lang="es"`.
- Se carga una fuente desde `fonts.cdnfonts.com` (dependencia externa) y hay un `preconnect` a `primefaces.org` que no se usa.
- `AppMenu` construye el menú dos veces al inicio (`effect()` en constructor + `ngOnInit()`).
- Solo hay 3 usos de `@if/@for` frente a **135** de `*ngIf/*ngFor`. No es un error, pero conviene unificar.
- No hay `ChangeDetectionStrategy.OnPush` en ningún componente, a pesar de usar signals.

---

## Qué eliminar (sin miedo, según lo revisado)

| Qué | Dónde | Por qué |
|---|---|---|
| Toda la demo Sakai | `src/app/pages/landing`, `auth`, `crud`, `dashboard`, `documentation`, `empty`, `uikit`, `service` | No están enrutadas |
| Rutas de demo | `pages/pages.routes.ts`, `pages/auth/auth.routes.ts`, `pages/uikit/uikit.routes.ts` | No se importan |
| Servicios demo | `pages/service/**` (customer, product, country, node, icon, photo) | Solo usados por demos |
| Pantalla obsoleta | `pages/sgvti/visitantes/**` | No enrutada; reemplazada por `features/sesiones` |
| Archivo de respaldo | `pages/sgvti/auth/login.component.ts_05112026` | No se compila y no aporta |
| Wrapper Auth | `services/auth.ts` + `services/auth.spec.ts` | Solo existe para un test trivial |
| Barrels sin uso | `core/services/index.ts`, `core/models/index.ts` | Nadie los importa (o se adoptan, pero no ambos) |
| Estilos demo | `src/assets/demo/**` y su `@use` en `styles.scss` | Plantilla Sakai |
| Estilos duplicados | `src/styles.scss` | No se referencia |
| Configurador de tema | `layout/component/app.configurator.ts` y `app.floatingconfigurator.ts` | Herramienta de demo visible al usuario |
| Imágenes sin usar | `public/cintillo-ministerio.jpg`, `login-banner.jpg`, `srcv-cintillo.jpg`, `srcv-login-background.jpg`, `srcv-logo-ministerio.jpeg` | No se referencian |
| Proxy mal ubicado | clave `"/api"` en `package.json` | JSON sin efecto; debe ir en `proxy.conf.json` |
| Dependencias innecesarias | `primeclt`, `@angular/platform-browser-dynamic`, `autoprefixer` | No se usan (verifica `@angular/cdk` y `@angular/animations`: son peer deps de PrimeNG, no los quites) |
| Config ESLint | `eslint.config.js` | O se arreglan dependencias/reglas/script, o se elimina |
| Duplicado de ruta | segunda entrada `administrador-sesiones` en `app.routes.ts` | Redundante |
| Datos demo | `FUNCIONARIOS_DEMO`, `loginComoRol`, `setUsuarioSesion`, catálogo demo en `auth.service.ts` | No deben existir en producción |
| `openapi.json` en la raíz del front | `Frontend/openapi.json` | No se usa en runtime; muévelo a `docs/` |
| README/LICENSE de Sakai | `README.md`, `LICENSE.md` | Reemplázalos por documentación propia (conserva la licencia si la plantilla la exige) |

---

## Plan de mejora recomendado, en orden

**Fase 0 — Limpieza (rápida, bajo riesgo)**

1. Borrar todo el código Sakai no enrutado y los assets/demos sin uso.
2. Corregir entornos: `environment.ts` para producción y `environment.development.ts` para local, con `fileReplacements` en `angular.json`.
3. Mover `app.routes.ts`, `app.config.ts` y `app.component.ts` a `src/app/`.
4. Unificar estilos en un solo `styles.scss`.
5. Quitar el bloque `/api` de `package.json` y crear `proxy.conf.json` si hace falta.

**Fase 1 — Unificar la base**

6. Dejar **una sola** fuente de DTOs (recomiendo `core/models`, por dominio).
7. Dejar **una sola** capa de servicios por dominio y eliminar `SgvtiService` o los `core/services` duplicados.
8. Eliminar los shims `core/guards/role.guard.ts` y `core/services/auth.service.ts`.
9. Decidir entre `AuthService.canX()` y `PermissionService.can()`; idealmente dejar solo `PermissionService` con un mapa de permisos.
10. Sacar los datos demo de `AuthService` y corregir la sesión por defecto.

**Fase 2 — Calidad de componentes**

11. Separar `.html`/`.scss` en los componentes grandes y dividirlos en contenedor + presentacionales.
12. Sacar la lógica HTTP/orquestación de los componentes hacia servicios/facades.
13. Añadir `ChangeDetectionStrategy.OnPush`.
14. Reemplazar `*ngIf/*ngFor` por `@if/@for` de forma progresiva.

**Fase 3 — Rendimiento y despliegue**

15. Pasar todas las rutas a `loadComponent`.
16. Añadir `budgets` en `angular.json` y un script `lint` real.
17. Añadir tests mínimos de guards, interceptor y servicios de dominio.
18. Optimizar imágenes del login y quitar la fuente externa o autoalojarla.

---

## Resumen

La app funciona, pero la estructura actual es la de una plantilla con una app encima y una refactorización inconclusa. Lo más rentable es terminar la migración a `core/` + `features/`, eliminar el código Sakai, unificar modelos/servicios/permisos y corregir los entornos. Con eso el proyecto baja bastante de tamaño y se vuelve mucho más mantenible sin tocar la funcionalidad.
