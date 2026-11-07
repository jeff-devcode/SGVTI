import { Routes } from '@angular/router';
import { SesionesListComponent } from './sesiones-list/sesiones-list.component';
import { SesionesBuscarCedulaComponent } from './sesion-buscar-cedula/sesion-buscar-cedula.component';
import { roleGuard } from '../../core/guards/role.guard';

export const SESIONES_ROUTES: Routes = [
    {
        path: '',
        component: SesionesListComponent,
        canActivate: [roleGuard],
        data: { roles: ['Administrador', 'Coordinador'] }
    },
    {
        path: 'buscar',
        component: SesionesBuscarCedulaComponent,
        canActivate: [roleGuard],
        data: { roles: ['Administrador', 'Coordinador'] }
    }
];

