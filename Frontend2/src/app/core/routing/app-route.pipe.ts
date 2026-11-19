import { Pipe, PipeTransform } from '@angular/core';
import { APP_ROUTES, AppRouteKey } from './route-paths';

/**
 * Resuelve una ruta absoluta a partir de su clave en APP_ROUTES.
 * Uso en plantillas: [routerLink]="'dashboard' | appRoute"
 */
@Pipe({ name: 'appRoute', standalone: true })
export class AppRoutePipe implements PipeTransform {
    transform(route: AppRouteKey): string {
        return APP_ROUTES[route];
    }
}
