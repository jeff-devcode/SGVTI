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
            // Un 401 del propio login es credencial inválida, no una sesión
            // expirada. Se deja que el formulario muestre el error y, si aplica,
            // reintente con la cédula recordada.
            const esIntentoDeLogin = req.url.includes('/Auth/login');

            if (error.status === 401 && !esIntentoDeLogin) {
                // Mantiene sincronizados el storage y los signals de sesión.
                authService.clearSession();
                router.navigate(['/sgvti/login'], { queryParams: { expired: 'true' } });
                return throwError(() => error);
            }

            return throwError(() => error);
        })
    );
};
