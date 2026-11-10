import { Component } from '@angular/core';
import { MenuItem } from 'primeng/api';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { StyleClassModule } from 'primeng/styleclass';
import { TooltipModule } from 'primeng/tooltip';
import { LayoutService } from '../service/layout.service';
import { AuthService } from '@/core/auth/auth.service';
import { PermissionService } from '@/core/auth/permission.service';

@Component({
    selector: 'app-topbar',
    standalone: true,
    imports: [RouterModule, CommonModule, StyleClassModule, TooltipModule],
    template: ` <div class="layout-topbar">
        <div class="layout-topbar-logo-container">
            <button class="layout-menu-button layout-topbar-action" (click)="layoutService.onMenuToggle()">
                <i class="pi pi-bars"></i>
            </button>
            <a class="layout-topbar-logo" routerLink="/sgvti/dashboard">
                <i class="pi pi-shield text-primary text-3xl mr-2"></i>
                <span class="font-extrabold tracking-wider">SRCV</span>
            </a>
        </div>

        <div class="layout-topbar-actions">
            <!-- Indicador de Usuario en Sesión Activa -->
            <div *ngIf="authService.currentUser() as user" class="hidden md:flex items-center gap-2 px-3 py-1 bg-surface-100 dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 text-xs">
                <i class="pi pi-user text-primary"></i>
                <span class="font-semibold text-surface-900 dark:text-surface-0">{{ user.nombreCompleto }}</span>
                <span [ngClass]="{
                    'bg-primary/20 text-primary border border-primary/30': user.nombreRol === 'Administrador',
                    'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300': user.nombreRol === 'Coordinador',
                    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': user.nombreRol === 'Funcionario',
                    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300': user.nombreRol === 'Receptor'
                }" class="px-2 py-0.5 rounded font-bold uppercase tracking-wider text-[10px]">
                    {{ user.nombreRol || 'Usuario' }}
                </span>
                <span *ngIf="user.nombreRol === 'Funcionario' && user.nombreSala" class="text-muted-color border-l border-surface-300 dark:border-surface-600 pl-2">
                    <i class="pi pi-building text-[10px] mr-1"></i>{{ user.nombreSala }}
                </span>
            </div>

            <div class="layout-config-menu">
                <button type="button" class="layout-topbar-action" (click)="toggleDarkMode()" [attr.aria-label]="layoutService.isDarkTheme() ? 'Activar modo claro' : 'Activar modo oscuro'" [pTooltip]="layoutService.isDarkTheme() ? 'Modo claro' : 'Modo oscuro'">
                    <i [ngClass]="{ 'pi ': true, 'pi-moon': layoutService.isDarkTheme(), 'pi-sun': !layoutService.isDarkTheme() }"></i>
                </button>
            </div>

            <button class="layout-topbar-menu-button layout-topbar-action" pStyleClass="@next" enterFromClass="hidden" enterActiveClass="animate-scalein" leaveToClass="hidden" leaveActiveClass="animate-fadeout" [hideOnOutsideClick]="true">
                <i class="pi pi-ellipsis-v"></i>
            </button>

            <div class="layout-topbar-menu hidden lg:block">
                <div class="layout-topbar-menu-content">
                    <button 
                        *ngIf="permissionService.can('create_solicitud')"
                        type="button" 
                        class="layout-topbar-action" 
                        routerLink="/sgvti/solicitudes/nueva" 
                        title="Nueva Solicitud">
                        <i class="pi pi-plus-circle"></i>
                        <span>Nueva Solicitud</span>
                    </button>
                    <button *ngIf="!authService.isFuncionario()" type="button" class="layout-topbar-action" routerLink="/sgvti/turnos" title="Monitor de Salas">
                        <i class="pi pi-desktop"></i>
                        <span>Monitor</span>
                    </button>
                    <button type="button" class="layout-topbar-action" (click)="authService.logout()" title="Cerrar Sesión">
                        <i class="pi pi-sign-out"></i>
                        <span>Salir</span>
                    </button>
                </div>
            </div>
        </div>
    </div>`
})
export class AppTopbar {
    items!: MenuItem[];

    constructor(
        public layoutService: LayoutService,
        public authService: AuthService,
        public permissionService: PermissionService
    ) { }

    toggleDarkMode() {
        this.layoutService.layoutConfig.update((state) => ({ ...state, darkTheme: !state.darkTheme }));
    }
}
