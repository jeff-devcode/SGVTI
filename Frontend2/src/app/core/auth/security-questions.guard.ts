import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Guard de exhortación de seguridad.
 *
 * Si el funcionario autenticado no posee preguntas de seguridad configuradas,
 * el backend restringe los módulos operativos mediante el middleware
 * `ExhortacionPreguntasSeguridadMiddleware`. Este guard replica la regla en el
 * cliente para ofrecer una experiencia coherente: redirige a la pantalla de
 * configuración antes de que el usuario reciba un 403.
 */
export const preguntasSeguridadGuard: CanActivateFn = (_route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
        return true;
    }

    if (!authService.mustConfigureSecurityQuestions()) {
        return true;
    }

    // La propia pantalla de configuración y sus rutas auxiliares siempre son accesibles.
    if (/^\/sgvti2\/seguridad(?:\/|\?|$)/.test(state.url)) {
        return true;
    }

    router.navigate(['/sgvti2/seguridad'], { queryParams: { requerido: 'true' } });
    return false;
};
