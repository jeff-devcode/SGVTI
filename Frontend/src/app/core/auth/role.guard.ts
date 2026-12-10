import { inject } from '@angular/core';
import { CanActivateFn, CanActivateChildFn, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './auth.service';
import { PermissionService } from './permission.service';

/**
 * Guard de autenticación general: asegura que el usuario tenga una sesión activa con token.
 */
export const authGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        router.navigate(['/sgvti/login']);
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

    const rolesPermitidos = route.data?.['roles'] as number[] | undefined;
    if (!rolesPermitidos || rolesPermitidos.length === 0) {
        return true;
    }

    if (permissionService.hasRole(rolesPermitidos)) {
        return true;
    }

    const rolActual = authService.userRole();
    console.warn(`Acceso denegado a ${state.url} para el rol "${rolActual}". Roles permitidos:`, rolesPermitidos);
    const destino = authService.isMonitor()
        ? '/sgvti/turnos'
        : authService.isReceptor()
            ? '/sgvti/solicitudes/nueva'
            : permissionService.can('control_solicitudes')
                ? '/sgvti/solicitudes'
                : permissionService.can('create_solicitud')
                    ? '/sgvti/solicitudes/nueva'
                    : '/sgvti/login';
    router.navigate([destino]);
    return false;
};

/**
 * Restringe a cada rol operativo a su única vista permitida:
 * - Agente de Atención: Control de Sala (/sgvti/solicitudes).
 * - Monitor: Monitor de Salas (/sgvti/turnos).
 * - Receptor: Nueva Solicitud (/sgvti/solicitudes/nueva).
 * Los tres conservan acceso a sus páginas de cuenta.
 */
export const funcionarioControlSalaGuard: CanActivateChildFn = (_route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const path = state.url.split('?')[0];
    const rutasCuenta = ['/sgvti/cambiar-contrasena', '/sgvti/seguridad'];

    if (authService.isFuncionario()) {
        return path === '/sgvti/solicitudes' || rutasCuenta.includes(path)
            ? true
            : router.parseUrl('/sgvti/solicitudes');
    }

    if (authService.isMonitor()) {
        return path === '/sgvti/turnos' || rutasCuenta.includes(path)
            ? true
            : router.parseUrl('/sgvti/turnos');
    }

    if (authService.isReceptor()) {
        return path === '/sgvti/solicitudes' ||
            path === '/sgvti/solicitudes/nueva' ||
            rutasCuenta.includes(path)
            ? true
            : router.parseUrl('/sgvti/solicitudes');
    }

    return true;
};
