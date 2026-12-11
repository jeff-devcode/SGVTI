# Plan: Cancelación de turnos con motivo o razón

> Documento de planificación. **No implementado todavía.**  
> Objetivo: permitir cancelar un turno indicando el motivo/razón, dejando trazabilidad y mostrando la información en la tabla operativa y en los reportes PDF/Excel/CSV.

---

## 1. Contexto actual

### Lo que ya existe

- Endpoint: `PUT /Turnos/{id}/cancelar` en `Backend/SGVTI.Api/WebApi/Endpoints/TurnosController.cs`.
- DTO: `TurnoCambioEstadoDto` ya posee `motivo` y `detalle`.
- Regla actual: solo se puede cancelar en estados **En Espera** o **Llamado**.
- Roles actuales: el backend bloquea al **Receptor**; pueden cancelar Administrador y Funcionario.
- Persistencia:
  - El motivo se guarda en `turnos.smotivo_cammbio`.
  - El evento se registra en `historial_turnos.sdetalle`.
- Al cancelar se registra `dfecha_finalizado_en`.
- El frontend ya tiene `TurnosService.cancelar()`, pero **ningún botón ni diálogo lo utiliza**.
- El filtro **Cancelados** no existe en la tabla de control.
- Las exportaciones no incluyen el motivo de cancelación.

### Restricción importante del proyecto

El README del backend establece la **Regla de Oro de Base de Datos**:

- Prohibido ejecutar DDL (`CREATE TABLE`, `ALTER TABLE`, `DROP TABLE`).
- Prohibido `EnsureCreated()` y `Migrate()`.
- Solo se permite mapear las tablas existentes del esquema `sgvti`.

Por eso la solución **no debe crear tablas ni columnas nuevas**. Se reutilizarán:

- `turnos.smotivo_cammbio` para el motivo corto.
- `historial_turnos.sdetalle` para el detalle completo y la auditoría.

---

## 2. Decisiones tomadas

| Tema | Decisión |
| :--- | :--- |
| Captura del motivo | Catálogo fijo + opción «Otro» con detalle obligatorio |
| Roles que cancelan | **Solo Administrador** |
| Estados cancelables | **En Espera** y **Llamado** |
| Visibilidad | Tabla operativa y reportes PDF/Excel/CSV |

---

## 3. Alternativas consideradas

| Alternativa | Descripción | Resultado |
| :--- | :--- | :--- |
| **A. Catálogo fijo + «Otro»** | Lista validada por el backend y textarea para «Otro» | **Elegida** |
| B. Texto libre con sugerencias | Textarea obligatorio con chips de motivos frecuentes | Descartada por datos inconsistentes |
| C. Catálogo cerrado | Solo motivos predefinidos, sin texto libre | Descartada por poca flexibilidad |
| D. Menú rápido de motivos | Botones directos para cancelar | Descartada por riesgo de cancelación accidental |

---

## 4. Catálogo de motivos

Se define en el backend, sin modificar la base de datos:

```json
[
  {
    "codigo": "DESISTIMIENTO",
    "descripcion": "Desistimiento del ciudadano",
    "requiereDetalle": false
  },
  {
    "codigo": "DUPLICADO",
    "descripcion": "Turno duplicado",
    "requiereDetalle": false
  },
  {
    "codigo": "ERROR_REGISTRO",
    "descripcion": "Error en el registro",
    "requiereDetalle": false
  },
  {
    "codigo": "SALA_CERRADA",
    "descripcion": "Cierre de sala / falta de personal",
    "requiereDetalle": false
  },
  {
    "codigo": "EMERGENCIA",
    "descripcion": "Emergencia",
    "requiereDetalle": false
  },
  {
    "codigo": "OTRO",
    "descripcion": "Otro",
    "requiereDetalle": true
  }
]
```

- Nuevo endpoint: `GET /turnos/motivos-cancelacion`.
- El frontend consume ese endpoint; no se duplica la lista.
- Si se elige `OTRO`, el detalle es obligatorio.

---

## 5. Backend

### Archivos a modificar

- `Backend/SGVTI.Application/UseCases/Turnos/TurnoService.cs`
- `Backend/SGVTI.Application/UseCases/Turnos/ITurnoService.cs`
- `Backend/SGVTI.Application/DTOs/Turnos/TurnoDto.cs`
- `Backend/SGVTI.Api/WebApi/Endpoints/TurnosController.cs`

### Cambios

1. Agregar el catálogo estático de motivos y el DTO `MotivoCancelacionDto`.
2. Exponer `GET /turnos/motivos-cancelacion`.
3. En `CancelarTurnoAsync`:
   - **Solo Administrador**: reemplazar `ValidarNoReceptor` por una validación `if (!_currentUser.IsAdmin)`.
   - Validar que el turno esté en `EnEspera` o `Llamado` (ya existe).
   - Validar que `motivo` sea un código del catálogo.
   - Si es `OTRO`, exigir `detalle` (mínimo 5 caracteres).
   - Limpiar espacios y limitar longitudes.
4. Guardar en `turnos.smotivo_cammbio`:
   - Motivo normal: la descripción, por ejemplo `"Desistimiento del ciudadano"`.
   - Motivo `OTRO`: `"Otro: <detalle>"` (truncado a ~150 caracteres para no exceder el campo).
5. Guardar en `historial_turnos.sdetalle`:
   - `"Turno T-001 cancelado. Motivo: Desistimiento del ciudadano."`
   - Con detalle: `"Turno T-001 cancelado. Motivo: Otro. Detalle: <texto completo>."`
6. Mantener la cancelación atómica actual (`TryCambiarEstadoAsync`) y la notificación en tiempo real.
7. Componer siempre el detalle del historial en el backend, sin depender de lo que envíe el frontend.

### Detalle importante: agente asignado vs. funcionario del evento

Hoy `CancelarTurnoAsync` pasa `funcionarioId` a `TryCambiarEstadoAsync`, lo que **sobrescribe el agente asignado** del turno. Como ahora solo cancela el Administrador, conviene:

- Registrar al Administrador en `historial_turnos` (quién canceló).
- **No modificar** `turnos.funcionario_id`, para no perder al agente que tenía el turno.

Esto requiere separar en `AplicarCambioEstadoAsync`:

- El funcionario del evento (quién ejecuta la acción).
- El funcionario asignado al turno.

Es un ajuste pequeño y evita que la columna «Agente» del reporte muestre al administrador en lugar del agente real.

---

## 6. Frontend

### Archivos a modificar

- `Frontend/src/app/core/models/turno.model.ts`
- `Frontend/src/app/core/services/turnos.service.ts`
- `Frontend/src/app/core/auth/permission.service.ts`
- `Frontend/src/app/features/solicitudes/control-solicitudes.component.ts`
- `Frontend/src/app/features/solicitudes/control-solicitudes.component.html`

### Cambios

1. Agregar `cancel_turno` a `ActionPermiso`, permitido solo para `ROL_IDS.administrador`.
2. Agregar `listarMotivosCancelacion()` al `TurnosService`.
3. Agregar `TextareaModule` al componente.
4. Estado del componente:
   - `modalCancelacionVisible`
   - `turnoParaCancelar`
   - `motivoCancelacionCodigo`
   - `detalleCancelacion`
   - `cancelando`
5. Métodos:
   - `abrirDialogoCancelacion(t)`: valida admin y estado.
   - `confirmarCancelacion()`: valida motivo/detalle y llama a `turnosService.cancelar()`.
6. Botón **Cancelar** en «Acciones de Flujo», visible solo si:
   - `authService.isAdmin()`
   - `permissionService.can('cancel_turno')`
   - estado `En Espera` o `Llamado`
   - `severity="danger"`, `[outlined]="true"`.
7. Diálogo similar al de reasignación:
   - Código y visitante del turno.
   - `p-select` de motivos.
   - `p-textarea` de detalle.
   - Aviso: «Esta acción no se puede deshacer».
   - Botones «Volver» y «Cancelar turno» (con loading).
8. Al confirmar:
   - Enviar `{ funcionarioId, motivo: codigo, detalle }`.
   - Toast de éxito y `cargarDatos()`.
   - En error, mostrar `getApiErrorMessage` y mantener el diálogo abierto.
9. Mostrar el motivo debajo del tag «Cancelado»:
   - Texto pequeño truncado.
   - Tooltip con el motivo completo.
10. Agregar el filtro **Cancelados** y su contador (`turnosCanceladosCount`), que hoy no existe.

---

## 7. Reportes

### Archivo a modificar

- `Frontend/src/app/core/services/turnos-export.service.ts`

### Cambios

1. Agregar `motivoCancelacion` a `TurnoExportRow`.
2. En `buildRows`:

   ```ts
   motivoCancelacion: this.esCancelado(turno.estado)
       ? (turno.smotivoCammbio || '')
       : ''
   ```

3. Excel y CSV: nueva columna **«Motivo cancelación»**.
4. PDF:
   - Opción recomendada: no agregar una columna extra; mostrar en la columna Estado `Cancelado — <motivo>` cuando aplique.
   - Alternativa: agregar una columna compacta solo cuando existan turnos cancelados.
5. Hoja «Resumen» del Excel: agregar una sección **«Cancelaciones por motivo»** agrupando por `motivoCancelacion`.

### Opcional

- Corregir el resumen diario: hoy `ResumenDiarioDto.Cancelados` siempre queda en 0 porque el repositorio no lo cuenta ni el servicio lo mapea. Si se desea, se agrega al gráfico de estados del dashboard.

---

## 8. Orden de implementación

1. Catálogo + endpoint + validaciones + restricción a Administrador.
2. Separar agente asignado vs. funcionario del evento.
3. Servicio/modelo/permiso en frontend.
4. Botón + diálogo + visualización + filtro.
5. Reportes PDF/Excel/CSV.
6. Pruebas manuales y build.

---

## 9. Pruebas sugeridas

- Admin cancela un turno en `EnEspera` y otro en `Llamado`.
- Funcionario y Receptor no ven el botón y la API les responde 403 si intentan forzar.
- «Otro» sin detalle es rechazado por frontend y backend.
- El turno desaparece de la cola activa y aparece en el filtro «Cancelados».
- El motivo se ve en la tabla, en el historial, en Excel, CSV y PDF.
- Cancelación concurrente devuelve 409 sin corromper el estado.
- La pantalla pública y el tablero se actualizan por SignalR.

---

## 10. Resumen de archivos

| Archivo | Cambio |
| :--- | :--- |
| `Backend/SGVTI.Application/UseCases/Turnos/TurnoService.cs` | Catálogo, validaciones, solo admin, historial, no sobrescribir agente |
| `Backend/SGVTI.Application/UseCases/Turnos/ITurnoService.cs` | Método para listar motivos |
| `Backend/SGVTI.Application/DTOs/Turnos/TurnoDto.cs` | `MotivoCancelacionDto` |
| `Backend/SGVTI.Api/WebApi/Endpoints/TurnosController.cs` | `GET /turnos/motivos-cancelacion` |
| `Frontend/src/app/core/models/turno.model.ts` | Modelo del catálogo |
| `Frontend/src/app/core/services/turnos.service.ts` | Listar motivos |
| `Frontend/src/app/core/auth/permission.service.ts` | Permiso `cancel_turno` solo admin |
| `Frontend/src/app/features/solicitudes/control-solicitudes.component.ts` | Estado y métodos del diálogo |
| `Frontend/src/app/features/solicitudes/control-solicitudes.component.html` | Botón, diálogo, motivo en tabla, filtro |
| `Frontend/src/app/core/services/turnos-export.service.ts` | Columna y resumen del motivo |
| `Frontend/src/app/features/dashboard/dashboard.component.ts` | Opcional: métrica de cancelados |

---

## 11. Notas para la futura implementación

- No crear tablas ni columnas: respetar la Regla de Oro de Base de Datos.
- El endpoint de cancelación ya existe; no se rompe el contrato actual.
- Mantener el patrón visual y de validación del diálogo de reasignación.
- Mantener el manejo de errores con `getApiErrorMessage` y la actualización por SignalR.
- Si más adelante se necesita un catálogo administrable, se podría evaluar una configuración externa o una tabla nueva, pero eso queda fuera de este plan por la restricción de DDL.
