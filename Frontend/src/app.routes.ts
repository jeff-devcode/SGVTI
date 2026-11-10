import { Routes } from '@angular/router';
import { SgvtiLoginComponent } from './app/pages/sgvti/auth/login.component';
import { SgvtiDashboardComponent } from './app/pages/sgvti/dashboard/dashboard.component';
import { SgvtiNuevaSolicitudComponent } from './app/pages/sgvti/solicitudes/nueva-solicitud.component';
import { SgvtiControlSolicitudesComponent } from './app/pages/sgvti/solicitudes/control-solicitudes.component';
import { SgvtiPantallaTurnosComponent } from './app/pages/sgvti/turnos/pantalla-turnos.component';
import { SgvtiSalasComponent } from './app/pages/sgvti/salas/salas.component';
import { SgvtiCambiarContrasenaComponent } from './app/pages/sgvti/auth/cambiar-contrasena.component';
import { AppLayout } from './app/layout/component/app.layout';
import { Notfound } from './app/pages/notfound/notfound';
import { authGuard, passwordChangeGuard, roleGuard } from './app/guards/role.guard';

export const appRoutes: Routes = [
    { path: '', redirectTo: 'sgvti/login', pathMatch: 'full' },
    { path: 'sgvti/login', component: SgvtiLoginComponent },
    { 
        path: 'sgvti', 
        component: AppLayout,
        canActivate: [authGuard],
        canActivateChild: [passwordChangeGuard],
        children: [
            { 
                path: 'dashboard', 
                component: SgvtiDashboardComponent
            },
            {
                path: 'cambiar-contrasena',
                component: SgvtiCambiarContrasenaComponent
            },
            { 
                path: 'solicitudes/nueva', 
                component: SgvtiNuevaSolicitudComponent,
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Receptor'] }
            },
            { 
                path: 'solicitudes', 
                component: SgvtiControlSolicitudesComponent,
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador', 'Funcionario'] }
            },
            { 
                path: 'turnos', 
                component: SgvtiPantallaTurnosComponent,
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador', 'Receptor'] }
            },
            {
                path: 'sesiones',
                loadChildren: () => import('./app/features/sesiones/sesiones.routes').then(m => m.SESIONES_ROUTES),
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador'] }
            },
            { 
                path: 'visitantes', 
                redirectTo: 'sesiones',
                pathMatch: 'full'
            },
            { 
                path: 'administrador-sesiones', 
                redirectTo: 'sesiones',
                pathMatch: 'full'
            },
            { 
                path: 'administrador-sesiones', 
                redirectTo: 'sesiones',
                pathMatch: 'full'
            },
            { 
                path: 'salas', 
                component: SgvtiSalasComponent,
                canActivate: [roleGuard],
                data: { roles: ['Administrador', 'Coordinador'] }
            },
            { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
    },
    { path: '**', component: Notfound }
];
