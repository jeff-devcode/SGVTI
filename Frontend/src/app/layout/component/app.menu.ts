import { Component, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { AppMenuitem } from './app.menuitem';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-menu',
    standalone: true,
    imports: [CommonModule, AppMenuitem, RouterModule],
    template: `<ul class="layout-menu">
        <ng-container *ngFor="let item of model; let i = index">
            <li app-menuitem *ngIf="!item.separator" [item]="item" [index]="i" [root]="true"></li>
            <li *ngIf="item.separator" class="menu-separator"></li>
        </ng-container>
    </ul> `
})
export class AppMenu implements OnInit {
    model: MenuItem[] = [];

    constructor(public authService: AuthService) {
        // Reaccionar ante cambios en la sesión de usuario
        effect(() => {
            // Se suscribe a los cambios del usuario actual
            this.authService.currentUser();
            this.construirMenu();
        });
    }

    ngOnInit() {
        this.construirMenu();
    }

    construirMenu() {
        const rol = this.authService.userRole()?.trim().toLowerCase();

        const recepcionItems: MenuItem[] = [];

        recepcionItems.push({
            label: 'Panel Principal',
            icon: 'pi pi-fw pi-home',
            routerLink: ['/sgvti/dashboard']
        });

        // Nueva Solicitud: permitido para Administrador y Receptor.
        if (rol === 'administrador' || rol === 'receptor') {
            recepcionItems.push({
                label: 'Nueva Solicitud',
                icon: 'pi pi-fw pi-plus-circle',
                routerLink: ['/sgvti/solicitudes/nueva']
            });
        }

        if (rol !== 'receptor') {
            recepcionItems.push({
                label: this.authService.isFuncionario() ? 'Control de Sala' : 'Control de Solicitudes',
                icon: 'pi pi-fw pi-list-check',
                routerLink: ['/sgvti/solicitudes']
            });
        }

        if (!this.authService.isFuncionario()) {
            recepcionItems.push({
                label: 'Monitor de Salas (TV)',
                icon: 'pi pi-fw pi-desktop',
                routerLink: ['/sgvti/turnos']
            });
        }

        const gestionItems: MenuItem[] = [];

        // Administración de Sesiones de Usuario: visible para Administrador y Coordinador
        if (rol === 'administrador' || rol === 'coordinador') {
            gestionItems.push({
                label: 'Administración de Sesiones',
                icon: 'pi pi-fw pi-users',
                routerLink: ['/sgvti/sesiones']
            });
        }

        // Salas & Espacios: visible para Administrador y Coordinador
        if (rol === 'administrador' || rol === 'coordinador') {
            gestionItems.push({
                label: 'Salas & Espacios',
                icon: 'pi pi-fw pi-building',
                routerLink: ['/sgvti/salas']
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
                    label: 'Cambiar contraseña',
                    icon: 'pi pi-fw pi-key',
                    routerLink: ['/sgvti/cambiar-contrasena']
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
