# Migración de Frontend2 a Frontend3 (Angular 21 + PrimeNG 21)

> `Frontend3` es una copia de `Frontend2` con la actualización y las mejoras recomendadas.
> **`Frontend2` no fue modificado.**

Fecha de la migración: 13/11/2026

---

## 1. Versiones

| Paquete | Frontend2 | Frontend3 |
|---|---|---|
| Angular | 20.3.35 | **21.2.26** |
| Angular CLI | 20.3.42 | **21.2.30** |
| Builder | `@angular-devkit/build-angular` | **`@angular/build`** |
| PrimeNG | 20.4.0 | **21.1.10** |
| `@primeuix/themes` | 1.2.5 | **2.0.3** |
| TypeScript | 5.8.3 | **5.9.3** |
| Tailwind CSS | 4.3.4 | 4.3.5 |
| chart.js | 4.4.2 (pin) | **4.6.1** |
| zone.js | 0.15.1 | 0.15.1 |
| Pruebas | Karma + Jasmine | **Vitest 4** |
| Node recomendado | 20/22 | **24 LTS** (`.nvmrc`) |

### ¿Por qué no Angular 22 / PrimeNG 22?

Angular 22 exige PrimeNG 22 como peer dependency. PrimeNG 22 pasó a un modelo dual
Community/Commercial con license key; la licencia Community gratuita **no aplica a
entidades del sector público**. Por eso Frontend3 se queda en Angular 21 + PrimeNG 21,
que siguen siendo MIT y con soporte hasta ~nov-2027.

---

## 2. Cambios aplicados

### Dependencias y build

- Actualización a Angular 21 y PrimeNG 21.
- Migración del builder webpack (`@angular-devkit/build-angular`) a
  **`@angular/build:application`** (esbuild + Vite).
- Migración de Karma/Jasmine a **Vitest** con el builder `@angular/build:unit-test`.
- `@angular/cdk` alineado a la versión 21 (peer de PrimeNG 21).
- `chart.js` actualizado a `^4.6.1` (ya no está pinneado a 4.4.2).
- Proyecto renombrado de `sakai-ng` a `sgvti-frontend`.
- Añadido `engines` en `package.json` y `.nvmrc` con Node 24.

### Seguridad

- `environment.ts` y `environment.development.ts` usan la ruta relativa
  **`/sgvti/api`**. Se elimina la IP interna `http://172.17.1.83` del bundle de
  producción y se evita el mixed content cuando el sitio se sirve por HTTPS.
  El proxy de desarrollo sigue apuntando al backend en `proxy.conf.json`.
- Fuente **Lato autoalojada** en `public/fonts/` (se eliminó la dependencia de
  `fonts.cdnfonts.com`).
- Cabeceras de seguridad en `vercel.json`: `X-Content-Type-Options`,
  `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `HSTS` y una
  **CSP en modo Report-Only** para validar antes de aplicarla en modo estricto.
- `AuthResponseDto` acepta `requiereCambioContrasena`; si el backend lo envía,
  tiene prioridad sobre la heurística local de contraseña temporal.

### Calidad y mantenimiento

- **ESLint** configurado (`eslint.config.js` + `npm run lint`), con reglas de
  Angular, TypeScript y Prettier. Pasa con 0 errores (las advertencias son deuda
  existente: `any`, `*ngIf`, etc.).
- Scripts nuevos: `lint`, `test:ci`, `audit:prod`.
- CI en `.github/workflows/ci.yml`: `npm ci` → lint → tests → build → auditoría
  de dependencias de runtime.
- `renovate.json` para agrupar actualizaciones de Angular, PrimeNG y tooling.
- Tests migrados de Jasmine a Vitest (`firstValueFrom` en lugar de callbacks
  `done`, matchers de Vitest y `provideHttpClientTesting`).

---

## 3. Verificación ejecutada

```bash
cd Frontend3
npm ci
npm run lint       # 0 errores, 56 advertencias heredadas
npm run test:ci    # 2 archivos, 10 tests OK
npm run build      # OK
npm run audit:prod # 0 vulnerabilidades de producción
npm audit          # 25 moderate, solo devDependencies
```

Resultado del build de producción:

- Initial total: **824.63 kB** raw / **190.96 kB** transfer.
- Chunks lazy para dashboard, login, sesiones, solicitudes, turnos, salas y seguridad.

### Sobre `npm audit`

- **Producción: 0 vulnerabilidades.**
- Las 25 alertas `moderate` restantes son de **herramientas de desarrollo**
  (`@angular/cli`, `typescript-eslint`, `@angular-eslint`). No llegan al bundle
  ni al navegador.
- No ejecutar `npm audit fix --force`: intentaría saltar a Angular 22 y, con ello,
  a PrimeNG 22 (licencia comercial).

---

## 4. Pendientes (requieren backend o decisión de producto)

1. **JWT en `localStorage`**: mover la sesión a cookie `HttpOnly`/`Secure`/`SameSite`
   desde el backend. Mientras tanto, mantener CSP estricta y revisar cualquier
   uso de `innerHTML`.
2. **Contraseña temporal hardcodeada** (`Trabajo*2026`): el backend debe devolver
   la clave una sola vez o exponer `requiereCambioContrasena`. Eliminar la
   constante del bundle cuando esté resuelto.
3. **CSP estricta**: pasar de `Report-Only` a modo enforcing después de validar
   los reportes (PrimeNG inyecta estilos en runtime, revisar `style-src`).
4. **URL de API por entorno**: si producción usa otro dominio, ajustar
   `environment.ts` en el pipeline de despliegue.
5. **Migraciones de estilo** (no bloqueantes): `*ngIf`/`*ngFor` → `@if`/`@for` e
   inyección por constructor → `inject()`.
6. **`@angular/animations`** está deprecado. `app.menuitem.ts` todavía usa
   `trigger()`. Reemplazarlo por transiciones CSS antes de un futuro Angular 22.
7. **Cobertura de tests**: solo hay specs de dos servicios. Añadir guards,
   interceptor JWT y flujos críticos (login, emisión de ticket).

---

## 5. Comandos útiles

```bash
# Desarrollo (proxy a /sgvti/api)
npm start

# Producción
npm run build

# Calidad
npm run lint
npm run test:ci
npm run format:check
npm run audit:prod
```

---

## 6. Rollback

`Frontend2` quedó intacto. Para volver atrás basta con seguir usando esa carpeta;
no se modificó ningún archivo compartido.
