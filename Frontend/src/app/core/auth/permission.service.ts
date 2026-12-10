import { Injectable, computed } from '@angular/core';
import { AuthService, ROL_IDS } from './auth.service';

export type ActionPermiso =
    | 'manage_users'        // Asignar rol y sala a funcionarios, gestionar roles (Admin)
    | 'manage_salas'        // Crear, editar, desactivar salas (Admin)
    | 'view_all_salas'      // Ver todas las salas (Admin)
    | 'create_solicitud'    // Registrar visitantes, visitas y turnos (Admin, Receptor)
    | 'control_solicitudes' // Ver tabla de control (Administrador, Funcionario y Receptor)
    | 'call_turno'          // Llamar, atender y finalizar turnos (Funcionario, Admin)
    | 'reassign_turno'      // Reasignar turnos a otro agente o sala (Admin, Receptor)
    | 'view_monitors';      // Ver monitores públicos de turnos y salas (Admin y Monitor)

@Injectable({
    providedIn: 'root'
})
export class PermissionService {
    constructor(private authService: AuthService) {}

    /**
     * Obtiene el nombre del rol del usuario en sesión
     */
    getRol(): string | null {
        return this.authService.userRole();
    }

    /**
     * Obtiene el ID numérico de la sala asignada al usuario
     */
    getSalaId(): number | null {
        return this.authService.assignedSalaId();
    }

    /**
     * Obtiene el nombre textual de la sala asignada al usuario
     */
    getNombreSala(): string | null {
        return this.authService.assignedSalaNombre();
    }

    /**
     * Obtiene el idFuncionario del usuario en sesión
     */
    getIdFuncionario(): number | null {
        return this.authService.idFuncionario();
    }

    /**
     * Verifica si el usuario actual posee uno o varios roles específicos
     */
    hasRole(roles: number | number[]): boolean {
        const rolActualId = this.authService.assignedRoleId();
        if (!rolActualId) return false;

        const rolesPermitidos = Array.isArray(roles) ? roles : [roles];
        return rolesPermitidos.includes(rolActualId);
    }

    /**
     * Verificación centralizada de capacidades y acciones del sistema
     */
    can(action: ActionPermiso): boolean {
        const rol = this.getRol();
        if (!rol) return false;

        switch (action) {
            case 'manage_users':
                // Administrador: acceso total. Puede gestionar roles (PUT /Funcionarios/{id}, GET/POST /Roles)
                return this.hasRole(ROL_IDS.administrador);

            case 'manage_salas':
                // Administrador puede gestionar salas (POST/PUT/DELETE)
                return this.hasRole(ROL_IDS.administrador);

            case 'view_all_salas':
                // Solo el Administrador ve todas las salas
                return this.hasRole(ROL_IDS.administrador);

            case 'create_solicitud':
                return this.hasRole([ROL_IDS.administrador, ROL_IDS.receptor]);

            case 'control_solicitudes':
                return this.hasRole([
                    ROL_IDS.administrador,
                    ROL_IDS.funcionario,
                    ROL_IDS.receptor
                ]);

            case 'call_turno':
                // Solo el agente de atención y el administrador operan turnos.
                return this.hasRole([ROL_IDS.funcionario, ROL_IDS.administrador]);

            case 'reassign_turno':
                // El administrador y el receptor pueden reasignar turnos.
                return this.hasRole([ROL_IDS.administrador, ROL_IDS.receptor]);

            case 'view_monitors':
                return this.hasRole([ROL_IDS.administrador, ROL_IDS.monitor]);

            default:
                return false;
        }
    }
}
