import { ProblemDetails } from '../models/problem-details.model';

/**
 * Extrae el mensaje de error de una respuesta de la API SGVTI (.NET / ProblemDetails RFC 7807)
 */
export const MENSAJE_ERROR_SIN_CONEXION = 'No se pudo conectar con el servidor. Verifique su conexión e intente nuevamente.';

/**
 * Detecta errores de red: backend caído, servidor sin respuesta o fallo de transporte.
 * En HTTP del navegador un fallo de red se entrega como un HttpErrorResponse con status 0.
 */
function esErrorDeRed(err: any): boolean {
    if (!err) return false;
    if (err.status === 0) return true;
    const mensaje = String(err?.message || err?.error?.message || err?.error?.msg || '');
    const patrones = ['failed to fetch', 'networkerror', 'network error', 'load failed', 'aborted', 'timeout', 'timed out', 'err_connection'];
    return err instanceof TypeError || patrones.some(p => mensaje.toLowerCase().includes(p));
}

export function getApiErrorMessage(err: any, mensajePorDefecto: string = 'Ocurrió un error en el servidor'): string {
    if (!err) return mensajePorDefecto;

    // Error de red: no hay conexión con el backend.
    if (esErrorDeRed(err)) {
        return MENSAJE_ERROR_SIN_CONEXION;
    }

    const problem = err.error as ProblemDetails | string | undefined;
    if (problem) {
        if (typeof problem === 'string') {
            return problem;
        }
        if (problem.detail) {
            return problem.detail;
        }
        if (problem.title) {
            return problem.title;
        }
    }

    if (err.error?.mensaje) {
        return err.error.mensaje;
    }
    if (err.error?.message) {
        return err.error.message;
    }

    // Errores de validación ModelState de ASP.NET Core
    if (err.error?.errors && typeof err.error.errors === 'object') {
        const keys = Object.keys(err.error.errors);
        if (keys.length > 0 && Array.isArray(err.error.errors[keys[0]])) {
            return err.error.errors[keys[0]][0];
        }
    }

    if (err.status === 401) {
        return 'Sesión expirada o no autorizada. Por favor inicie sesión nuevamente.';
    }
    if (err.status === 403) {
        return 'No tiene los permisos requeridos para realizar esta acción.';
    }
    if (err.status === 404) {
        return 'El recurso solicitado no fue encontrado.';
    }
    return err.message || mensajePorDefecto;
}
