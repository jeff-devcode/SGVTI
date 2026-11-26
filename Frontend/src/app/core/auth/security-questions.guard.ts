import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Guard de exhortación de seguridad.
 *
 * Si el usuario no posee preguntas de seguridad configuradas, se redirige a
 * configurarlas antes de acceder a los módulos operativos. El agente de
 * atención (rol 3) está exento de este requisito.
 */
export const preguntasSeguridadGuard: CanActivateFn = (_route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        return true;
    }

    if (authService.isFuncionario()) {
        return true;
    }

    if (!authService.mustConfigureSecurityQuestions()) {
        return true;
    }

    // La propia pantalla de configuración y sus rutas auxiliares siempre son accesibles.
    if (/^\/sgvti\/seguridad(?:\/|\?|$)/.test(state.url)) {
        return true;
    }

    router.navigate(['/sgvti/seguridad'], { queryParams: { requerido: 'true' } });
    return false;
};
