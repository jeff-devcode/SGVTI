import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { PermissionService } from '../services/permission.service';

/**
 * Guard de autenticación general: asegura que el usuario tenga una sesión activa con token.
 */
export const authGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        router.navigate(['/sgvti/login']);
        return false;
    }
    return true;
};

/**
 * Mientras la sesión use la contraseña temporal, permite únicamente abrir el formulario de cambio.
 */
export const passwordChangeGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state: RouterStateSnapshot) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.mustChangePassword() && route.routeConfig?.path !== 'cambiar-contrasena') {
        router.navigate(['/sgvti/cambiar-contrasena']);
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
        router.navigate(['/sgvti/login']);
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
        ? '/sgvti/solicitudes'
        : permissionService.can('create_solicitud')
            ? '/sgvti/solicitudes/nueva'
            : '/sgvti/login';
    router.navigate([destino]);
    return false;
};
