import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './auth.service';
import { PermissionService } from './permission.service';
import { APP_ROUTES } from '../routing/route-paths';

/**
 * Guard de autenticación general: asegura que el usuario tenga una sesión activa con token.
 */
export const authGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        router.navigate([APP_ROUTES.login]);
        return false;
    }
    return true;
};

/**
 * Guard de control de acceso por rol: verifica que el rol del usuario esté en la lista permitida de la ruta.
 */
export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const authService = inject(AuthService);
    const permissionService = inject(PermissionService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        router.navigate([APP_ROUTES.login]);
        return false;
    }

    const rolesPermitidos = route.data?.['roles'] as string[] | undefined;
    if (!rolesPermitidos || rolesPermitidos.length === 0) {
        return true;
    }

    if (permissionService.hasRole(rolesPermitidos)) {
        return true;
    }

    const rolActual = authService.userRole();
    console.warn(`Acceso denegado a ${state.url} para el rol "${rolActual}". Roles permitidos:`, rolesPermitidos);
    const destino = permissionService.can('control_solicitudes')
        ? APP_ROUTES.solicitudes
        : permissionService.can('create_solicitud')
            ? APP_ROUTES.nuevaSolicitud
            : APP_ROUTES.login;
    router.navigate([destino]);
    return false;
};

/**
 * Restringe el Monitor de Salas (TV) a los roles con permiso view_monitors.
 * Los usuarios con rol Funcionario (Procurador) no pueden acceder.
 */
export const monitorSalasGuard: CanActivateFn = () => {
    const permissionService = inject(PermissionService);
    const router = inject(Router);

    if (permissionService.can('view_monitors')) {
        return true;
    }

    router.navigate([APP_ROUTES.solicitudes]);
    return false;
};
