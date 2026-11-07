import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { MessageService } from 'primeng/api';
import { FuncionariosService } from '../../../core/services/funcionarios.service';
import { PgFuncionarioResponseDto } from '../../../core/models/funcionario.model';
import { SesionDetallePanelComponent } from '../sesion-detalle-panel/sesion-detalle-panel.component';
import { SesionFormComponent } from '../sesion-form/sesion-form.component';
import { getApiErrorMessage } from '../../../utils/error.util';

export type VistaBuscador = 'busqueda' | 'encontrado' | 'no_encontrado' | 'alta' | 'edicion';

@Component({
    selector: 'app-sesiones-buscar-cedula',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        InputTextModule,
        SelectModule,
        ButtonModule,
        MessageModule,
        SesionDetallePanelComponent,
        SesionFormComponent
    ],
    template: `
        <div class="flex flex-col gap-6">
            <!-- Barra Superior de Búsqueda por Cédula -->
            <div class="p-5 bg-surface-50 dark:bg-surface-800/50 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm">
                <div class="flex items-center gap-2 mb-3 text-primary font-semibold text-base">
                    <i class="pi pi-search"></i>
                    <span>Buscar Funcionario por Documento de Identidad</span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                    <!-- Nacionalidad -->
                    <div class="md:col-span-3">
                        <label class="block text-xs font-semibold text-surface-600 dark:text-surface-300 mb-1">
                            Nacionalidad
                        </label>
                        <p-select
                            [options]="nacionalidades"
                            optionLabel="label"
                            optionValue="value"
                            [(ngModel)]="snacionalidad"
                            class="w-full"
                            [style]="{ width: '100%' }" />
                    </div>

                    <!-- Número de Cédula -->
                    <div class="md:col-span-6">
                        <label class="block text-xs font-semibold text-surface-600 dark:text-surface-300 mb-1">
                            Número de Cédula (1 a 9 dígitos)
                        </label>
                        <input
                            pInputText
                            type="text"
                            [(ngModel)]="ncedulaIdentStr"
                            (input)="filtrarSoloNumeros($event)"
                            (keyup.enter)="buscar()"
                            placeholder="Ej. 12345678"
                            maxlength="9"
                            inputmode="numeric"
                            class="w-full" />
                    </div>

                    <!-- Botón Buscar -->
                    <div class="md:col-span-3 flex gap-2">
                        <p-button
                            label="Buscar"
                            icon="pi pi-search"
                            [loading]="buscando()"
                            [disabled]="!ncedulaIdentStr.trim()"
                            (onClick)="buscar()"
                            class="w-full"
                            [style]="{ width: '100%' }" />

                        <p-button
                            *ngIf="vista() !== 'busqueda'"
                            icon="pi pi-eraser"
                            severity="secondary"
                            [outlined]="true"
                            (onClick)="limpiar()"
                            pTooltip="Limpiar búsqueda" />
                    </div>
                </div>

                <small *ngIf="errorBusqueda()" class="text-red-500 block mt-2 text-xs">
                    {{ errorBusqueda() }}
                </small>
            </div>

            <!-- PASO A: FUNCIONARIO ENCONTRADO -->
            <div *ngIf="vista() === 'encontrado' && funcionarioEncontrado()" class="flex flex-col gap-4">
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2 text-green-700 dark:text-green-400 font-bold text-sm">
                        <i class="pi pi-check-circle"></i>
                        <span>Funcionario encontrado en la base de datos</span>
                    </div>
                    <p-button
                        label="Nueva búsqueda"
                        icon="pi pi-arrow-left"
                        severity="secondary"
                        [text]="true"
                        size="small"
                        (onClick)="limpiar()" />
                </div>

                <app-sesion-detalle-panel
                    [funcionario]="funcionarioEncontrado()!"
                    (editar)="iniciarEdicion($event)"
                    (cambiarRol)="iniciarEdicion($event)"
                    (estadoCambiado)="onEstadoCambiado($event)" />
            </div>

            <!-- PASO B: NO ENCONTRADO -> PANEL 'AÚN ASÍ REGISTRAR AL USUARIO' -->
            <div *ngIf="vista() === 'no_encontrado'" class="p-6 bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-2xl flex flex-col items-center text-center gap-4">
                <div class="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-300 flex items-center justify-center text-3xl font-bold">
                    <i class="pi pi-user-minus"></i>
                </div>
                <div>
                    <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0 m-0 mb-1">
                        Funcionario no encontrado
                    </h3>
                    <p class="text-muted-color text-sm max-w-md m-0">
                        No se encontró ningún registro para el documento <strong class="text-surface-900 dark:text-surface-0">{{ snacionalidad }}-{{ ncedulaIdentStr }}</strong>.
                    </p>
                </div>
                <div class="flex flex-wrap gap-3">
                    <p-button
                        label="Aún así registrar al usuario"
                        icon="pi pi-user-plus"
                        severity="primary"
                        (onClick)="iniciarAltaDirecta()" />
                    <p-button
                        label="Buscar otro documento"
                        icon="pi pi-refresh"
                        severity="secondary"
                        [outlined]="true"
                        (onClick)="limpiar()" />
                </div>
            </div>

            <!-- FORMULARIO DE ALTA (Cuando no existe o se presiona registrar) -->
            <div *ngIf="vista() === 'alta'" class="p-6 bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-2xl shadow-sm">
                <div class="flex items-center justify-between pb-4 mb-4 border-b border-surface-200 dark:border-surface-700">
                    <div>
                        <h2 class="text-lg font-bold text-surface-900 dark:text-surface-0 m-0">
                            Alta de Nuevo Funcionario
                        </h2>
                        <span class="text-xs text-muted-color">
                            Registrando cédula {{ snacionalidad }}-{{ ncedulaIdentStr }} en SRCV
                        </span>
                    </div>
                    <p-button
                        icon="pi pi-times"
                        severity="secondary"
                        [rounded]="true"
                        [text]="true"
                        (onClick)="cancelarFormulario()" />
                </div>

                <app-sesion-form
                    modo="alta"
                    [initialNacionalidad]="snacionalidad"
                    [initialCedula]="ncedulaIdentNum()"
                    (guardado)="onFuncionarioCreado($event)"
                    (cancelar)="cancelarFormulario()" />
            </div>

            <!-- FORMULARIO DE EDICIÓN (Cuando se presiona editar en funcionario encontrado) -->
            <div *ngIf="vista() === 'edicion' && funcionarioEncontrado()" class="p-6 bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 rounded-2xl shadow-sm">
                <div class="flex items-center justify-between pb-4 mb-4 border-b border-surface-200 dark:border-surface-700">
                    <div>
                        <h2 class="text-lg font-bold text-surface-900 dark:text-surface-0 m-0">
                            Modificar Datos del Funcionario
                        </h2>
                        <span class="text-xs text-muted-color">
                            Actualizando a {{ funcionarioEncontrado()?.nombreCompleto }} ({{ funcionarioEncontrado()?.cedulaCompleta }})
                        </span>
                    </div>
                    <p-button
                        icon="pi pi-times"
                        severity="secondary"
                        [rounded]="true"
                        [text]="true"
                        (onClick)="cancelarEdicion()" />
                </div>

                <app-sesion-form
                    modo="edicion"
                    [funcionario]="funcionarioEncontrado()!"
                    (guardado)="onFuncionarioActualizado($event)"
                    (cancelar)="cancelarEdicion()" />
            </div>
        </div>
    `
})
export class SesionesBuscarCedulaComponent {
    @Input() prefillNacionalidad: string = 'V';
    @Input() prefillCedula?: number;

    @Output() funcionarioCreado = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() funcionarioActualizado = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() cancelar = new EventEmitter<void>();

    private funcionariosService = inject(FuncionariosService);
    private messageService = inject(MessageService);

    snacionalidad: string = 'V';
    ncedulaIdentStr: string = '';
    buscando = signal<boolean>(false);
    errorBusqueda = signal<string>('');
    vista = signal<VistaBuscador>('busqueda');
    funcionarioEncontrado = signal<PgFuncionarioResponseDto | null>(null);

    nacionalidades = [
        { label: 'V - Venezolano', value: 'V' },
        { label: 'E - Extranjero', value: 'E' },
        { label: 'J - Jurídico / Especial', value: 'J' }
    ];

    ncedulaIdentNum(): number {
        return Number(this.ncedulaIdentStr) || 0;
    }

    filtrarSoloNumeros(event: any): void {
        const input = event.target as HTMLInputElement;
        this.ncedulaIdentStr = input.value.replace(/\D/g, '').slice(0, 9);
        this.errorBusqueda.set('');
    }

    buscar(): void {
        const cedulaNum = Number(this.ncedulaIdentStr);
        if (!cedulaNum || isNaN(cedulaNum)) {
            this.errorBusqueda.set('Por favor ingrese un número de cédula válido.');
            return;
        }

        this.buscando.set(true);
        this.errorBusqueda.set('');
        this.funcionarioEncontrado.set(null);

        this.funcionariosService.buscarPorCedula(this.snacionalidad, cedulaNum).subscribe({
            next: (funcionario) => {
                this.buscando.set(false);
                if (funcionario) {
                    this.funcionarioEncontrado.set(funcionario);
                    this.vista.set('encontrado');
                } else {
                    this.vista.set('no_encontrado');
                }
            },
            error: (err) => {
                this.buscando.set(false);
                const mensaje = getApiErrorMessage(err, 'Error al consultar la cédula del funcionario.');
                this.errorBusqueda.set(mensaje);
            }
        });
    }

    iniciarAltaDirecta(): void {
        this.vista.set('alta');
    }

    iniciarEdicion(funcionario: PgFuncionarioResponseDto): void {
        this.funcionarioEncontrado.set(funcionario);
        this.vista.set('edicion');
    }

    cancelarEdicion(): void {
        this.vista.set('encontrado');
    }

    cancelarFormulario(): void {
        this.vista.set('no_encontrado');
    }

    limpiar(): void {
        this.ncedulaIdentStr = '';
        this.errorBusqueda.set('');
        this.funcionarioEncontrado.set(null);
        this.vista.set('busqueda');
    }

    onEstadoCambiado(funcionario: PgFuncionarioResponseDto): void {
        this.funcionarioEncontrado.set(funcionario);
        this.funcionarioActualizado.emit(funcionario);
    }

    onFuncionarioCreado(funcionario: any): void {
        this.funcionarioCreado.emit(funcionario);
        this.limpiar();
    }

    onFuncionarioActualizado(funcionario: PgFuncionarioResponseDto): void {
        this.funcionarioEncontrado.set(funcionario);
        this.funcionarioActualizado.emit(funcionario);
        this.vista.set('encontrado');
    }
}
