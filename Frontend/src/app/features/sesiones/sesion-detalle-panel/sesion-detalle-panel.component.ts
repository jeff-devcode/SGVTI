import { Component, Input, Output, EventEmitter, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PgFuncionarioResponseDto } from '../../../core/models/funcionario.model';
import { FuncionariosService } from '../../../core/services/funcionarios.service';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../utils/error.util';

@Component({
    selector: 'app-sesion-detalle-panel',
    standalone: true,
    imports: [
        CommonModule,
        ButtonModule,
        TagModule,
        TooltipModule,
    ],
    template: `
        <div *ngIf="funcionario" class="border border-surface-200 dark:border-surface-700 bg-surface-0 dark:bg-surface-900 rounded-2xl p-6 shadow-sm">
            <!-- Encabezado con estado -->
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-surface-200 dark:border-surface-700">
                <div class="flex items-center gap-4">
                    <div class="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 flex items-center justify-center text-primary text-2xl font-bold">
                        <i class="pi pi-user"></i>
                    </div>
                    <div>
                        <div class="flex items-center gap-2">
                            <h2 class="text-xl font-bold text-surface-900 dark:text-surface-0 m-0">
                                {{ funcionario.nombreCompleto || (funcionario.sprimerNombre + ' ' + funcionario.sprimerApellido) }}
                            </h2>
                            <p-tag
                                [value]="funcionario.benabled ? 'ACTIVO' : 'INACTIVO'"
                                [severity]="funcionario.benabled ? 'success' : 'danger'"
                                [rounded]="true" />
                        </div>
                        <span class="text-sm font-semibold text-muted-color">
                            {{ funcionario.cedulaCompleta || (funcionario.snacionalidad + '-' + funcionario.ncedulaIdent) }}
                        </span>
                    </div>
                </div>

                <!-- Aviso de restricción si es Coordinador y no tiene permisos -->
                <div *ngIf="esAccionRestringida()" class="px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs flex items-center gap-2">
                    <i class="pi pi-exclamation-triangle"></i>
                    <span>{{ motivoRestriccion() }}</span>
                </div>
            </div>

            <!-- Grilla de detalles informativos -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-6">
                <!-- Rol -->
                <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-100 dark:border-surface-800">
                    <span class="text-xs font-semibold text-muted-color uppercase tracking-wider block mb-1">
                        Rol Institucional
                    </span>
                    <div class="flex items-center gap-2 text-surface-900 dark:text-surface-0 font-bold">
                        <i class="pi pi-shield text-primary"></i>
                        <span>{{ funcionario.nombreRol || 'Sin rol asignado' }}</span>
                    </div>
                </div>

                <!-- Sala -->
                <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-100 dark:border-surface-800">
                    <span class="text-xs font-semibold text-muted-color uppercase tracking-wider block mb-1">
                        Sala Asignada
                    </span>
                    <div class="flex items-center gap-2 text-surface-900 dark:text-surface-0 font-bold">
                        <i class="pi pi-building text-primary"></i>
                        <span>{{ funcionario.nombreSala || 'No aplica / Sin sala' }}</span>
                    </div>
                </div>

                <!-- Fecha de Registro -->
                <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-100 dark:border-surface-800">
                    <span class="text-xs font-semibold text-muted-color uppercase tracking-wider block mb-1">
                        Fecha de Registro
                    </span>
                    <div class="flex items-center gap-2 text-surface-900 dark:text-surface-0 font-medium text-sm">
                        <i class="pi pi-calendar text-muted-color"></i>
                        <span>{{ funcionario.dfechaCreacion ? (funcionario.dfechaCreacion | date:'dd/MM/yyyy HH:mm') : 'No registrada' }}</span>
                    </div>
                </div>

                <!-- Identificador del Sistema -->
                <div class="p-4 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-100 dark:border-surface-800">
                    <span class="text-xs font-semibold text-muted-color uppercase tracking-wider block mb-1">
                        ID Funcionario
                    </span>
                    <div class="flex items-center gap-2 text-surface-900 dark:text-surface-0 font-mono text-sm">
                        <i class="pi pi-id-card text-muted-color"></i>
                        <span>#{{ funcionario.idFuncionario || 'N/A' }}</span>
                    </div>
                </div>
            </div>

            <!-- Barra de Acciones -->
            <div class="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-surface-200 dark:border-surface-700">
                <!-- Botón Cambiar Rol -->
                <p-button
                    label="Cambiar Rol"
                    icon="pi pi-shield"
                    severity="secondary"
                    [outlined]="true"
                    [disabled]="esAccionRestringida()"
                    [pTooltip]="esAccionRestringida() ? motivoRestriccion() : 'Reasignar rol y sala'"
                    (onClick)="onCambiarRol()" />

                <!-- Botón Editar Completo -->
                <p-button
                    label="Editar Funcionario"
                    icon="pi pi-user-edit"
                    severity="primary"
                    [disabled]="esAccionRestringida()"
                    [pTooltip]="esAccionRestringida() ? motivoRestriccion() : 'Editar información del funcionario'"
                    (onClick)="onEditar()" />

            </div>
        </div>
    `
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
        const currentRole = this.authService.userRole()?.toLowerCase();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRole === 'coordinador') {
            // No puede modificarse a sí mismo
            if (this.funcionario.idFuncionario === currentUserId) return true;
            // No puede modificar a Administradores
            if (this.funcionario.nombreRol?.toLowerCase() === 'administrador') return true;
        }

        return false;
    });

    motivoRestriccion = computed(() => {
        if (!this.funcionario) return '';
        const currentRole = this.authService.userRole()?.toLowerCase();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRole === 'coordinador') {
            if (this.funcionario.idFuncionario === currentUserId) {
                return 'No puedes modificar tu propia cuenta institucional.';
            }
            if (this.funcionario.nombreRol?.toLowerCase() === 'administrador') {
                return 'No tienes permisos para modificar cuentas con rol de Administrador.';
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
