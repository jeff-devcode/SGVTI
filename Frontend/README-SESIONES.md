# Módulo de Gestión de Usuarios (Administración de Sesiones) — SGVTI

Este documento describe la arquitectura, integración y flujo operativo del módulo **Administración de Sesiones** (Gestión de Funcionarios/Usuarios) en el frontend Angular del sistema **SGVTI** (Sistema de Registro y Control de Visitantes y Turnos), alineado al contrato OpenAPI 3.1.0. La URL base se configura en los archivos de entorno de Angular (`environment.ts` y `environment.development.ts`; ver `README.md`).

---

## 1. Arquitectura y Estructura de Archivos

```
Frontend/src/app/
├── core/
│   ├── auth/
│   │   ├── auth.service.ts             # Sesión, login, cambio de contraseña
│   │   ├── permission.service.ts       # Reglas de autorización por rol/acción
│   │   └── role.guard.ts               # authGuard y roleGuard
│   ├── http/
│   │   ├── jwt.interceptor.ts          # Inyección de token y manejo de 401
│   │   └── error.util.ts               # ProblemDetails (RFC 7807)
│   ├── models/                         # Única fuente de DTOs por dominio
│   │   ├── auth.model.ts
│   │   ├── funcionario.model.ts
│   │   ├── problem-details.model.ts
│   │   ├── rol.model.ts
│   │   ├── sala.model.ts
│   │   ├── turno.model.ts
│   │   ├── visitante.model.ts
│   │   └── visita.model.ts
│   └── services/
│       ├── funcionarios.service.ts     # CRUD y búsqueda por cédula (/Funcionarios)
│       ├── roles.service.ts            # Listado de roles (/Roles)
│       ├── salas.service.ts            # CRUD de salas (/Salas)
│       ├── turnos.service.ts           # Turnos y resumen diario
│       ├── visitantes.service.ts       # Visitantes y visitas
│       └── catalogos.service.ts        # Tipos de atención y estados
├── shared/
│   └── components/
│       ├── page-header/                # Card de título reutilizable
│       ├── password-change-modal/      # Aviso obligatorio de contraseña
│       └── ticket-dialog/              # Comprobante de turno
├── layout/                             # topbar, sidebar, menu, footer
└── features/
    └── sesiones/
        ├── sesion-form/
        │   ├── sesion-form.component.ts
        │   └── sesion-form.component.html
        ├── sesion-detalle-panel/
        │   ├── sesion-detalle-panel.component.ts
        │   └── sesion-detalle-panel.component.html
        ├── sesion-buscar-cedula/
        │   ├── sesion-buscar-cedula.component.ts
        │   └── sesion-buscar-cedula.component.html
        ├── sesiones-list/
        │   ├── sesiones-list.component.ts
        │   └── sesiones-list.component.html
        └── sesiones.routes.ts
```

---

## 2. Roles del Sistema y Reglas de Negocio

| Rol | Alcance en el Sistema | Reglas Específicas en Administración de Sesiones |
| :--- | :--- | :--- |
| **Administrador** | Acceso total al sistema | Puede crear, editar, habilitar/inhabilitar cualquier funcionario y asignar cualquier rol y sala. |
| **Coordinador** | Gestión operativa avanzada | Puede gestionar funcionarios con las siguientes restricciones:<br>• **NO** puede asignar el rol "Administrador".<br>• **NO** puede editar ni inhabilitar cuentas con rol "Administrador".<br>• **NO** puede modificarse ni inhabilitarse a sí mismo. |
| **Funcionario** | Solo Control de Solicitudes de su sala asignada | **Acceso denegado** al módulo por `roleGuard`. **Obligatorio asignarle sala** (`salaId`). |
| **Receptor** | Registro de Solicitudes y Monitor TV | **Acceso denegado** al módulo por `roleGuard`. **No maneja sala** (`salaId = null`). |

> ⚠️ **Regla Transversal de Sala**: El campo `salaId` es obligatorio **únicamente** si el rol seleccionado es **Funcionario**. En cualquier otro rol, el campo se oculta/deshabilita y no se envía en el payload (o se envía como `null`).

---

## 3. Flujo Principal: Buscador de Cédula + Alta Condicional

El componente `SesionesBuscarCedulaComponent` orquesta el flujo de interacción:

```mermaid
flowchart TD
    A[Búsqueda: Seleccionar Nac V/E/J + Ingresar Cédula] --> B[GET /Funcionarios/cedula/{nac}/{cedula}]
    B -->|200 OK: Funcionario Existe| C[Paso A: SesionDetallePanelComponent]
    B -->|404 Not Found: No Existe| D[Paso B: Panel Funcionario no encontrado]
    C --> C1[Modo Lectura: Datos, Rol, Sala, Estado]
    C --> C2[Acción: Editar Funcionario]
    C --> C3[Acción: Cambiar Rol]
    C --> C4[Acción: Toggle Habilitar/Inhabilitar con p-confirmDialog]
    D --> E[Botón 'Aún así registrar al usuario']
    E --> F[SesionFormComponent Modo Alta]
    F -->|Cédula y Nac prellenadas| G[Validación de campos + Contraseña segura]
    G --> H[POST /Auth/register con RegisterFuncionarioDto]
    H -->|201 Created| I[Toast Éxito + Refrescar Tabla]
    H -->|409 Conflict| J[Toast: Cédula ya registrada]
    H -->|400 BadRequest| K[Toast con ProblemDetails detail/errors]
```

---

## 4. Endpoints y DTOs del Backend Consumidos

1. **Listar funcionarios**:
   - `GET /Funcionarios?soloActivos=false`
2. **Buscar por cédula**:
   - `GET /Funcionarios/cedula/{nacionalidad}/{cedula}`
   - Retorna `PgFuncionarioResponseDto` o `404 Not Found`.
3. **Registro de funcionario**:
   - `POST /Auth/register`
   - Body: `RegisterFuncionarioDto` (`snacionalidad`, `ncedulaIdent`, `sprimerNombre`, `ssegundoNombre`, `sprimerApellido`, `ssegundoApellido`, `password`, `confirmPassword`, `rolId`, `salaId?`).
4. **Actualización de funcionario**:
   - `PUT /Funcionarios/{id}`
   - Body: `PgFuncionarioUpdateDto` (`sprimerNombre`, `ssegundoNombre`, `sprimerApellido`, `ssegundoApellido`, `rolId`, `salaId`, `benabled`).
5. **Catálogos auxiliares**:
   - `GET /Roles`
   - `GET /Salas?soloActivas=true`

---

## 5. Tema Visual Sakai Blue y PrimeNG Theme

- **Paleta CSS en `styles.scss`**:
  ```scss
  :root {
      --sgvti-primary: #3B82F6;
      --sgvti-primary-hover: #2563EB;
      --sgvti-primary-light: #EFF6FF;
      --sgvti-primary-dark: #1D4ED8;
      --primary-color: #3B82F6;
      --primary-color-text: #ffffff;
  }
  ```
- **Configuración en `app.config.ts`**:
  Se utiliza `@primeuix/themes` con `definePreset(Aura, { semantic: { primary: { ... } } })` para unificar toda la suite de componentes PrimeNG (botones, tablas, diálogos, selectores) con la estética azul corporativa de Sakai.

---

## 6. Guía de Pruebas Rápidas

1. **Compilar el proyecto**:
   ```powershell
   Set-Location -Path Frontend
   npx ng build
   ```
2. **Ejecutar pruebas unitarias**:
   ```powershell
   Set-Location -Path Frontend
   npx ng test --no-watch --browsers=ChromeHeadless
   ```
3. **Probar el flujo de búsqueda y alta**:
   - Iniciar sesión como `Administrador` o `Coordinador`.
   - Navegar a `Administración de Sesiones` (`/sgvti/sesiones`).
   - Clic en el botón **"Nuevo Funcionario"**.
   - Ingresar una cédula existente (ej. `100000001` con `V`):
     - Debe mostrarse el panel **"Funcionario encontrado"** con sus datos en modo lectura.
     - Si está conectado como `Coordinador`, verificar que no pueda editar la cuenta del Administrador ni su propia cuenta.
   - Ingresar una cédula inexistente (ej. `25999888` con `V`):
     - Debe mostrarse el aviso **"Funcionario no encontrado"** y el botón **"Aún así registrar al usuario"**.
     - Clic en registrar: el formulario se abre con `V` y `25999888` prellenados.
     - Seleccionar el rol `Funcionario`: verificar que el campo **"Sala Asignada"** se activa y es obligatorio.
     - Cambiar a rol `Receptor` o `Coordinador`: verificar que el campo **"Sala Asignada"** se deshabilita/oculta y se elimina la validación obligatoria.
     - Completar campos y guardar: se enviará `POST /Auth/register` y la tabla se actualizará automáticamente.

