import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
    const router = inject(Router);
    const authService = inject(AuthService);

    const token = authService.token();

    const authReq = token
        ? req.clone({
              setHeaders: { Authorization: `Bearer ${token}` }
          })
        : req;

    return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401) {
                // Mantiene sincronizados el storage y los signals de sesión.
                authService.clearSession();
                router.navigate(['/sgvti/login'], { queryParams: { expired: 'true' } });
                return throwError(() => error);
            }

            // Replica el bloqueo de seguridad del backend, excepto para el rol 3,
            // que no requiere configurar preguntas.
            if (
                error.status === 403 &&
                !authService.isFuncionario() &&
                esBloqueoPorPreguntasSeguridad(error)
            ) {
                authService.marcarPreguntasSeguridadPendientes();

                if (!/^\/sgvti\/seguridad(?:\/|\?|$)/.test(router.url)) {
                    router.navigate(['/sgvti/seguridad'], { queryParams: { requerido: 'true' } });
                }
            }

            return throwError(() => error);
        })
    );
};

function esBloqueoPorPreguntasSeguridad(error: HttpErrorResponse): boolean {
    const cuerpo = error.error;
    if (!cuerpo || typeof cuerpo !== 'object') {
        return false;
    }

    return (
        cuerpo.codigo === 'PREGUNTAS_SEGURIDAD_REQUERIDAS' ||
        cuerpo.requiereConfigurarPreguntasSeguridad === true
    );
}
