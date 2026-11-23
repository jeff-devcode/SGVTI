import { Routes } from '@angular/router';
import { SesionesListComponent } from './sesiones-list/sesiones-list.component';
import { SesionesBuscarCedulaComponent } from './sesion-buscar-cedula/sesion-buscar-cedula.component';
import { roleGuard } from '@/core/auth/role.guard';
import { ROL_IDS } from '@/core/auth/auth.service';

export const SESIONES_ROUTES: Routes = [
    {
        path: '',
        component: SesionesListComponent,
        canActivate: [roleGuard],
        data: { roles: [ROL_IDS.administrador, ROL_IDS.coordinador] }
    },
    {
        path: 'buscar',
        component: SesionesBuscarCedulaComponent,
        canActivate: [roleGuard],
        data: { roles: [ROL_IDS.administrador, ROL_IDS.coordinador] }
    }
];

