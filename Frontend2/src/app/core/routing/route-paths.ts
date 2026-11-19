import { environment } from '../../../environments/environment';

/**
 * ÚNICO lugar donde se declara la ruta principal de Frontend2.
 * Para cambiarla basta con ajustar environment.appBasePath y recompilar.
 */
export const APP_BASE = environment.appBasePath.replace(/^\/+|\/+$/g, ''); // 'sgvti2'

/** Rutas relativas: se usan en app.routes.ts (children y redirectTo). */
export const APP_SEGMENTS = {
    login: 'login',
    dashboard: 'dashboard',
    cambiarContrasena: 'cambiar-contrasena',
    seguridad: 'seguridad',
    catalogoSeguridad: 'seguridad/catalogo',
    solicitudes: 'solicitudes',
    nuevaSolicitud: 'solicitudes/nueva',
    turnos: 'turnos',
    sesiones: 'sesiones',
    salas: 'salas'
} as const;

/** Rutas absolutas: se usan en router.navigate, routerLink y guards. */
export const APP_ROUTES = {
    base: `/${APP_BASE}`,
    login: `/${APP_BASE}/${APP_SEGMENTS.login}`,
    dashboard: `/${APP_BASE}/${APP_SEGMENTS.dashboard}`,
    cambiarContrasena: `/${APP_BASE}/${APP_SEGMENTS.cambiarContrasena}`,
    seguridad: `/${APP_BASE}/${APP_SEGMENTS.seguridad}`,
    catalogoSeguridad: `/${APP_BASE}/${APP_SEGMENTS.catalogoSeguridad}`,
    solicitudes: `/${APP_BASE}/${APP_SEGMENTS.solicitudes}`,
    nuevaSolicitud: `/${APP_BASE}/${APP_SEGMENTS.nuevaSolicitud}`,
    turnos: `/${APP_BASE}/${APP_SEGMENTS.turnos}`,
    sesiones: `/${APP_BASE}/${APP_SEGMENTS.sesiones}`,
    salas: `/${APP_BASE}/${APP_SEGMENTS.salas}`
} as const;

export type AppRouteKey = keyof typeof APP_ROUTES;

/** Para rutas armadas en tiempo de ejecución (con parámetros, etc.). */
export function appRoute(path = ''): string {
    const limpio = path.replace(/^\/+|\/+$/g, '');
    return limpio ? `/${APP_BASE}/${limpio}` : `/${APP_BASE}`;
}

/** True si la url actual está en `route` o en una de sus subrutas. */
export function isRouteWithin(url: string, route: string): boolean {
    const base = route.replace(/\/+$/, '');
    return url === base || url.startsWith(`${base}/`) || url.startsWith(`${base}?`);
}
