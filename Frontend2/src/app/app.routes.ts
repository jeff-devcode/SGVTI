import { Routes } from '@angular/router';
import { AppLayout } from './layout/component/app.layout';
import { authGuard, roleGuard, monitorSalasGuard } from './core/auth/role.guard';
import { preguntasSeguridadGuard } from './core/auth/security-questions.guard';
import { APP_BASE, APP_SEGMENTS as S } from './core/routing/route-paths';

export const appRoutes: Routes = [
    { path: '', redirectTo: `${APP_BASE}/${S.login}`, pathMatch: 'full' },
    {
        path: `${APP_BASE}/${S.login}`,
        loadComponent: () => import('./features/auth/login.component').then(m => m.SgvtiLoginComponent)
    },
    {
        path: APP_BASE,
        component: AppLayout,
        canActivate: [authGuard, preguntasSeguridadGuard],
        children: [
            {
                path: S.dashboard,
                loadComponent: () =>
                    import('./features/dashboard/dashboard.component').then(m => m.SgvtiDashboardComponent)
            },
            {
                path: S.cambiarContrasena,
                loadComponent: () =>
                    import('./features/auth/cambiar-contrasena.component').then(m => m.SgvtiCambiarContrasenaComponent)
            },
            {
                path: S.catalogoSeguridad,
                loadComponent: () =>
                    import('./features/seguridad/catalogo-preguntas/catalogo-preguntas.component').then(m => m.SgvtiCatalogoPreguntasComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador'] }
            },
            {
                path: S.seguridad,
                loadComponent: () =>
                    import('./features/seguridad/mis-preguntas-seguridad.component').then(m => m.SgvtiMisPreguntasSeguridadComponent)
            },
            {
                path: S.nuevaSolicitud,
                loadComponent: () =>
                    import('./features/solicitudes/nueva-solicitud.component').then(m => m.SgvtiNuevaSolicitudComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Receptor'] }
            },
            {
                path: S.solicitudes,
                loadComponent: () =>
                    import('./features/solicitudes/control-solicitudes.component').then(m => m.SgvtiControlSolicitudesComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador', 'Funcionario'] }
            },
            {
                path: S.turnos,
                loadComponent: () =>
                    import('./features/turnos/pantalla-turnos.component').then(m => m.SgvtiPantallaTurnosComponent),
                canActivate: [roleGuard, monitorSalasGuard],
                data: { roles: ['Administrador', 'Coordinador', 'Receptor'] }
            },
            {
                path: S.sesiones,
                loadChildren: () => import('./features/sesiones/sesiones.routes').then(m => m.SESIONES_ROUTES),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador'] }
            },
            { path: 'visitantes', redirectTo: S.sesiones, pathMatch: 'full' },
            { path: 'administrador-sesiones', redirectTo: S.sesiones, pathMatch: 'full' },
            {
                path: S.salas,
                loadComponent: () => import('./features/salas/salas.component').then(m => m.SgvtiSalasComponent),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador'] }
            },
            { path: '', redirectTo: S.dashboard, pathMatch: 'full' }
        ]
    },
    {
        path: '**',
        loadComponent: () => import('./features/notfound/notfound').then(m => m.Notfound)
    }
];
