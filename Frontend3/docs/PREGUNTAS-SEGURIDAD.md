# Preguntas de Seguridad (Frontend)

Implementación Angular de la funcionalidad de configuración y administración de
preguntas de seguridad, alineada a los endpoints `/PreguntasSeguridad` y
`/Seguridad` del backend SGVTI.

## Estructura

| Archivo | Responsabilidad |
| --- | --- |
| `core/models/pregunta-seguridad.model.ts` | DTOs tipados del catálogo y de la configuración del funcionario. |
| `core/services/preguntas-seguridad.service.ts` | Acceso HTTP + signals de estado (`catalogo`, `misPreguntas`, `estado`). |
| `core/auth/security-questions.guard.ts` | Redirige a `/sgvti/seguridad` si el funcionario debe configurar sus preguntas. |
| `core/http/jwt.interceptor.ts` | Detecta el `403 PREGUNTAS_SEGURIDAD_REQUERIDAS` del middleware y replica el bloqueo en el cliente. |
| `features/seguridad/mis-preguntas-seguridad.*` | Pantalla del funcionario: seleccionar hasta 6 preguntas y registrar respuestas. |
| `features/seguridad/catalogo-preguntas/*` | CRUD del catálogo maestro (solo Administrador). |

## Rutas

| Ruta | Acceso | Descripción |
| --- | --- | --- |
| `/sgvti/seguridad` | Todos los autenticados | Configurar / actualizar preguntas de seguridad. |
| `/sgvti/seguridad/catalogo` | Administrador | Gestión del catálogo maestro. |

## Flujo de exhortación

1. El login devuelve `requiereConfigurarPreguntasSeguridad` y
   `totalPreguntasSeguridadConfiguradas`.
2. `AuthService` persiste la exhortación en `localStorage`
   (`sgvti_preguntas_seguridad_requeridas`) y la expone con el signal
   `mustConfigureSecurityQuestions`.
3. El guard impide navegar a los módulos operativos y redirige a la pantalla de
   configuración.
4. Si el backend responde `403` con `codigo: "PREGUNTAS_SEGURIDAD_REQUERIDAS"`,
   el interceptor activa la exhortación y redirige a `/sgvti/seguridad`.
5. Tras guardar por primera vez, se solicita un nuevo inicio de sesión: el token
   actual conserva el claim `requiere_preguntas_seg=true` y el middleware del
   backend mantiene el bloqueo hasta renovarlo.

## Reglas de negocio replicadas en el cliente

- Mínimo 1 pregunta, máximo 6 (`maximoPermitido` lo informa el backend).
- Sin preguntas duplicadas (selección por `idPreguntaSeg`).
- Cada respuesta requiere entre 2 y 200 caracteres.
- El backend reemplaza el lote completo de forma atómica, por lo que al
  actualizar se deben registrar de nuevo todas las respuestas.
- Las respuestas nunca se devuelven al cliente ni se almacenan en el navegador.
