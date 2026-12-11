import { Component, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { AuthService, ROL_IDS } from '@/core/auth/auth.service';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    templateUrl: './app.menu.html'
})
export class AppMenu {
    model: MenuItem[] = [];

    constructor(public authService: AuthService) {
        // El menú se reconstruye cuando cambia la sesión o la exhortación de seguridad.
        effect(() => {
            this.authService.currentUser();
            this.authService.mustConfigureSecurityQuestions();
            this.construirMenu();
        });
    }

    construirMenu() {
        const rolId = this.authService.assignedRoleId();

        const cuentaItems: MenuItem[] = [
            {
                label: 'Seguridad',
                icon: 'pi pi-fw pi-user',
                items: [
                    {
                        label: 'Preguntas de Seguridad',
                        icon: 'pi pi-fw pi-shield',
                        routerLink: ['/sgvti/seguridad']
                    },
                    {
                        label: 'Cambiar contraseña',
                        icon: 'pi pi-fw pi-key',
                        routerLink: ['/sgvti/cambiar-contrasena']
                    }
                ]
            },
            {
                label: 'Cerrar Sesión',
                icon: 'pi pi-fw pi-sign-out',
                command: () => this.authService.logout()
            }
        ];

        // El Monitor solo tiene acceso al monitor de salas y a las páginas de cuenta.
        if (this.authService.isMonitor()) {
            this.model = [
                {
                    label: 'Monitor',
                    items: [
                        {
                            label: 'Monitor de Salas (TV)',
                            icon: 'pi pi-fw pi-desktop',
                            routerLink: ['/sgvti/turnos']
                        }
                    ]
                },
                {
                    label: 'Cuenta & Sesión',
                    items: cuentaItems
                }
            ];
            return;
        }

        // El Receptor puede registrar nuevas solicitudes y consultar/reasignar
        // el control de solicitudes, además de sus páginas de cuenta.
        if (this.authService.isReceptor()) {
            this.model = [
                {
                    label: 'Atención & Solicitudes',
                    items: [
                        {
                            label: 'Nueva Solicitud',
                            icon: 'pi pi-fw pi-plus-circle',
                            routerLink: ['/sgvti/solicitudes/nueva']
                        },
                        {
                            label: 'Control de Solicitudes',
                            icon: 'pi pi-fw pi-list-check',
                            routerLink: ['/sgvti/solicitudes']
                        }
                    ]
                },
                {
                    label: 'Cuenta & Sesión',
                    items: cuentaItems
                }
            ];
            return;
        }

        const recepcionItems: MenuItem[] = [];

        recepcionItems.push({
            label: 'Panel Principal',
            icon: 'pi pi-fw pi-home',
            routerLink: ['/sgvti/dashboard']
        });

        // Nueva Solicitud: permitido para Administrador (el Receptor tiene su propio menú).
        if (rolId === ROL_IDS.administrador) {
            recepcionItems.push({
                label: 'Nueva Solicitud',
                icon: 'pi pi-fw pi-plus-circle',
                routerLink: ['/sgvti/solicitudes/nueva']
            });
        }

        if (rolId === ROL_IDS.administrador || rolId === ROL_IDS.funcionario) {
            recepcionItems.push({
                label: this.authService.isFuncionario() ? 'Control de Sala' : 'Control de Solicitudes',
                icon: 'pi pi-fw pi-list-check',
                routerLink: ['/sgvti/solicitudes']
            });
        }

        if (rolId === ROL_IDS.administrador) {
            recepcionItems.push({
                label: 'Monitor de Salas (TV)',
                icon: 'pi pi-fw pi-desktop',
                routerLink: ['/sgvti/turnos']
            });
        }

        const gestionItems: MenuItem[] = [];
        const catalogoItems: MenuItem[] = [];

        // Administración de usuarios: solo Administrador
        if (rolId === ROL_IDS.administrador) {
            gestionItems.push({
                label: 'Usuarios y Roles',
                icon: 'pi pi-fw pi-users',
                routerLink: ['/sgvti/sesiones']
            });
        }

        // Salas: solo Administrador
        if (rolId === ROL_IDS.administrador) {
            catalogoItems.push({
                label: 'Salas y Motivos',
                icon: 'pi pi-fw pi-building',
                routerLink: ['/sgvti/salas']
            });
        }

        // Preguntas de seguridad: exclusivo del Administrador
        if (rolId === ROL_IDS.administrador) {
            catalogoItems.push({
                label: 'Preguntas',
                icon: 'pi pi-fw pi-shield',
                routerLink: ['/sgvti/seguridad/catalogo']
            });
        }

        if (catalogoItems.length > 0) {
            gestionItems.push({
                label: 'Catálogos',
                icon: 'pi pi-fw pi-book',
                items: catalogoItems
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
            items: cuentaItems
        });

        this.model = menu;
    }
}
