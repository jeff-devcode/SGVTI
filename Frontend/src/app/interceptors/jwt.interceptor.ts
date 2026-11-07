import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
    const router = inject(Router);

    let token: string | null = null;
    if (typeof window !== 'undefined' && window.localStorage) {
        token = localStorage.getItem('sgvti_token');
    }

    let authReq = req;
    if (token) {
        authReq = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`
            }
        });
    }

    return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {
            if (error.status === 401) {
                // Manejo de 401: limpiar token, datos de sesión y redirigir al login
                if (typeof window !== 'undefined' && window.localStorage) {
                    localStorage.removeItem('sgvti_token');
                    localStorage.removeItem('sgvti_sesion_actual');
                }
                router.navigate(['/sgvti/login'], { queryParams: { expired: 'true' } });
            }
            return throwError(() => error);
        })
    );
};

