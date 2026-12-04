import { Component, Input, Output, EventEmitter, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PgFuncionarioResponseDto } from '@/core/models/funcionario.model';
import { FuncionariosService } from '@/core/services/funcionarios.service';
import { AuthService, ROL_IDS } from '@/core/auth/auth.service';
import { getApiErrorMessage } from '@/core/http/error.util';

@Component({
    selector: 'app-sesion-detalle-panel',
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        TagModule,
        TooltipModule,
    ],
    templateUrl: './sesion-detalle-panel.component.html'
})
export class SesionDetallePanelComponent {
    @Input() funcionario?: PgFuncionarioResponseDto;

    @Output() editar = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() cambiarRol = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() estadoCambiado = new EventEmitter<PgFuncionarioResponseDto>();

    private authService = inject(AuthService);
    private funcionariosService = inject(FuncionariosService);
    private messageService = inject(MessageService);
    private confirmationService = inject(ConfirmationService);

    // Evalúa si la acción está restringida para el usuario actual (Coordinador)
    esAccionRestringida = computed(() => {
        if (!this.funcionario) return false;
        const currentRoleId = this.authService.assignedRoleId();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRoleId === ROL_IDS.coordinador) {
            // No puede modificarse a sí mismo
            if (this.funcionario.idFuncionario === currentUserId) return true;
            // No puede modificar a Administradores
            if (this.funcionario.rolId === ROL_IDS.administrador) return true;
        }

        return false;
    });

    motivoRestriccion = computed(() => {
        if (!this.funcionario) return '';
        const currentRoleId = this.authService.assignedRoleId();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRoleId === ROL_IDS.coordinador) {
            if (this.funcionario.idFuncionario === currentUserId) {
                return `Como ${this.authService.userRole() || 'tu rol'}, no puedes modificar tu propia cuenta institucional.`;
            }
            if (this.funcionario.rolId === ROL_IDS.administrador) {
                return `No tienes permisos para modificar cuentas con rol de ${this.funcionario.nombreRol || 'ese rol'}.`;
            }
        }

        return '';
    });

    onEditar(): void {
        if (this.funcionario && !this.esAccionRestringida()) {
            this.editar.emit(this.funcionario);
        }
    }

    onCambiarRol(): void {
        if (this.funcionario && !this.esAccionRestringida()) {
            this.cambiarRol.emit(this.funcionario);
        }
    }

    confirmarCambioEstado(): void {
        if (!this.funcionario?.idFuncionario || this.esAccionRestringida()) return;

        const nuevoEstado = !this.funcionario.benabled;
        const accionTexto = nuevoEstado ? 'habilitar' : 'inhabilitar';
        const nombre = this.funcionario.nombreCompleto || `${this.funcionario.sprimerNombre} ${this.funcionario.sprimerApellido}`;

        this.confirmationService.confirm({
            message: `¿Está seguro de que desea ${accionTexto} la cuenta de "${nombre}" (${this.funcionario.cedulaCompleta})?`,
            header: `Confirmar ${nuevoEstado ? 'Habilitación' : 'Inhabilitación'}`,
            icon: nuevoEstado ? 'pi pi-check-circle text-green-500' : 'pi pi-exclamation-triangle text-red-500',
            acceptLabel: nuevoEstado ? 'Sí, Habilitar' : 'Sí, Inhabilitar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: nuevoEstado ? 'p-button-success' : 'p-button-danger',
            rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
            accept: () => {
                this.ejecutarCambioEstado(nuevoEstado);
            }
        });
    }

    private ejecutarCambioEstado(nuevoEstado: boolean): void {
        if (!this.funcionario?.idFuncionario) return;

        this.funcionariosService.actualizar(this.funcionario.idFuncionario, {
            sprimerNombre: this.funcionario.sprimerNombre,
            ssegundoNombre: this.funcionario.ssegundoNombre ?? null,
            sprimerApellido: this.funcionario.sprimerApellido,
            ssegundoApellido: this.funcionario.ssegundoApellido ?? null,
            rolId: this.funcionario.rolId,
            salaId: this.funcionario.salaId,
            benabled: nuevoEstado
        }).subscribe({
            next: (actualizado) => {
                this.funcionario = {
                    ...this.funcionario,
                    ...actualizado,
                    benabled: nuevoEstado
                };
                this.messageService.add({
                    severity: 'success',
                    summary: 'Estado Actualizado',
                    detail: `La cuenta ha sido ${nuevoEstado ? 'habilitada' : 'inhabilitada'} correctamente.`
                });
                this.estadoCambiado.emit(this.funcionario);
            },
            error: (err) => {
                const detalle = getApiErrorMessage(err, 'No se pudo cambiar el estado de la cuenta.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: detalle
                });
            }
        });
    }
}
