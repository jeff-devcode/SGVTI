import { Routes } from '@angular/router';
import { AppLayout } from './layout/component/app.layout';
import { authGuard, roleGuard } from './core/auth/role.guard';

export const appRoutes: Routes = [
    { path: '', redirectTo: 'sgvti/login', pathMatch: 'full' },
    {
        path: 'sgvti/login',
        loadComponent: () => import('./features/auth/login.component').then(m => m.SgvtiLoginComponent)
    },
    {
        path: 'sgvti',
        component: AppLayout,
        canActivate: [authGuard],
        children: [
            {
                path: 'dashboard',
                loadComponent: () =>
                    import('./features/dashboard/dashboard.component').then(m => m.SgvtiDashboardComponent)
            },
            {
                path: 'cambiar-contrasena',
                loadComponent: () =>
                    import('./features/auth/cambiar-contrasena.component').then(m => m.SgvtiCambiarContrasenaComponent)
            },
            {
                path: 'solicitudes/nueva',
                loadComponent: () =>
                    import('./features/solicitudes/nueva-solicitud.component').then(m => m.SgvtiNuevaSolicitudComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Receptor'] }
            },
            {
                path: 'solicitudes',
                loadComponent: () =>
                    import('./features/solicitudes/control-solicitudes.component').then(m => m.SgvtiControlSolicitudesComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador', 'Funcionario'] }
            },
            {
                path: 'turnos',
                loadComponent: () =>
                    import('./features/turnos/pantalla-turnos.component').then(m => m.SgvtiPantallaTurnosComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador', 'Receptor'] }
            },
            {
                path: 'sesiones',
                loadChildren: () => import('./features/sesiones/sesiones.routes').then(m => m.SESIONES_ROUTES),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador'] }
            },
            { path: 'visitantes', redirectTo: 'sesiones', pathMatch: 'full' },
            { path: 'administrador-sesiones', redirectTo: 'sesiones', pathMatch: 'full' },
            {
                path: 'salas',
                loadComponent: () => import('./features/salas/salas.component').then(m => m.SgvtiSalasComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador'] }
            },
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    },
    {
        path: '**',
        loadComponent: () => import('./features/notfound/notfound').then(m => m.Notfound)
    }
];
