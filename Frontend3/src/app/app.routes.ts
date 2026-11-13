import { Routes } from '@angular/router';
import { AppLayout } from './layout/component/app.layout';
import { authGuard, roleGuard, monitorSalasGuard } from './core/auth/role.guard';
import { preguntasSeguridadGuard } from './core/auth/security-questions.guard';

export const appRoutes: Routes = [
    { path: '', redirectTo: 'inspectoria/login', pathMatch: 'full' },
    {
        path: 'inspectoria/login',
        loadComponent: () => import('./features/auth/login.component').then(m => m.SgvtiLoginComponent)
    },
    {
        path: 'inspectoria',
        component: AppLayout,
        canActivate: [authGuard, preguntasSeguridadGuard],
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
                path: 'seguridad/catalogo',
                loadComponent: () =>
                    import('./features/seguridad/catalogo-preguntas/catalogo-preguntas.component').then(m => m.SgvtiCatalogoPreguntasComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador'] }
            },
            {
                path: 'seguridad',
                loadComponent: () =>
                    import('./features/seguridad/mis-preguntas-seguridad.component').then(m => m.SgvtiMisPreguntasSeguridadComponent)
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
                canActivate: [roleGuard, monitorSalasGuard],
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
