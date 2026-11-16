import { Component, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { AuthService } from '@/core/auth/auth.service';
import { PermissionService } from '@/core/auth/permission.service';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    templateUrl: './app.menu.html'
})
export class AppMenu {
    model: MenuItem[] = [];

    constructor(
        public authService: AuthService,
        public permissionService: PermissionService
    ) {
        // El menú se reconstruye cuando cambia la sesión o la exhortación de seguridad.
        effect(() => {
            this.authService.currentUser();
            this.authService.mustConfigureSecurityQuestions();
            this.construirMenu();
        });
    }

    construirMenu() {
        const rol = this.authService.userRole()?.trim().toLowerCase();

        const recepcionItems: MenuItem[] = [];

        recepcionItems.push({
            label: 'Panel Principal',
            icon: 'pi pi-fw pi-home',
            routerLink: ['/sgvti2/dashboard']
        });

        // Nueva Solicitud: permitido para Administrador y Receptor.
        if (rol === 'administrador' || rol === 'receptor') {
            recepcionItems.push({
                label: 'Nueva Solicitud',
                icon: 'pi pi-fw pi-plus-circle',
                routerLink: ['/sgvti2/solicitudes/nueva']
            });
        }

        if (rol !== 'receptor') {
            recepcionItems.push({
                label: this.authService.isFuncionario() ? 'Control de Sala' : 'Control de Solicitudes',
                icon: 'pi pi-fw pi-list-check',
                routerLink: ['/sgvti2/solicitudes']
            });
        }

        if (this.permissionService.can('view_monitors')) {
            recepcionItems.push({
                label: 'Monitor de Salas (TV)',
                icon: 'pi pi-fw pi-desktop',
                routerLink: ['/sgvti2/turnos']
            });
        }

        const gestionItems: MenuItem[] = [];

        // Administración de usuarios: visible para Administrador y Coordinador
        if (rol === 'administrador' || rol === 'coordinador') {
            gestionItems.push({
                label: 'Gestión de Usuarios',
                icon: 'pi pi-fw pi-users',
                routerLink: ['/sgvti2/sesiones']
            });
        }

        // Salas & Espacios: visible para Administrador y Coordinador
        if (rol === 'administrador' || rol === 'coordinador') {
            gestionItems.push({
                label: 'Salas & Espacios',
                icon: 'pi pi-fw pi-building',
                routerLink: ['/sgvti2/salas']
            });
        }

        // Catálogo maestro de preguntas de seguridad: exclusivo del Administrador
        if (rol === 'administrador') {
            gestionItems.push({
                label: 'Catálogo de Preguntas',
                icon: 'pi pi-fw pi-shield',
                routerLink: ['/sgvti2/seguridad/catalogo']
            });
        }

        const menu: MenuItem[] = [
            {
                label: 'Atención & Solicitudes',
                items: recepcionItems
            }
        ];

        if (gestionItems.length > 0) {
            menu.push({
                label: 'Administración & Gestión',
                items: gestionItems
            });
        }

        menu.push({
            label: 'Cuenta & Sesión',
            items: [
                {
                    label: 'Preguntas de Seguridad',
                    icon: 'pi pi-fw pi-shield',
                    routerLink: ['/sgvti2/seguridad']
                },
                {
                    label: 'Cambiar contraseña',
                    icon: 'pi pi-fw pi-key',
                    routerLink: ['/sgvti2/cambiar-contrasena']
                },
                {
                    label: 'Cerrar Sesión',
                    icon: 'pi pi-fw pi-sign-out',
                    command: () => this.authService.logout()
                }
            ]
        });

        this.model = menu;
    }
}
