import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select';
import { MessageService } from 'primeng/api';
import { AuthService } from '../../../services/auth.service';
import { SgvtiService } from '../services/sgvti.service';
import {
    PgFuncionarioResponseDto,
    PgFuncionarioUpdateDto,
    PgRolResponseDto,
    PgSalaResponseDto
} from '../models/sgvti.models';
import { getApiErrorMessage } from '../../../utils/error.util';

@Component({
    selector: 'app-sgvti-visitantes',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        TagModule,
        SelectModule
    ],
    template: `
        <div class="card">
            <!-- Header -->
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <i class="pi pi-users text-primary text-2xl"></i>
                        <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">
                            Administrador de Sesiones de Usuario
                        </h1>
                    </div>
                    <p class="text-muted-color m-0 text-sm">
                        Búsqueda de funcionarios por cédula y asignación institucional de roles y salas de atención.
                    </p>
                </div>
                <p-button 
                    label="Refrescar Lista" 
                    icon="pi pi-refresh" 
                    severity="secondary" 
                    [outlined]="true"
                    (onClick)="cargarDatos()" />
            </div>

            <!-- 4.a: Búsqueda por Cédula (GET /Funcionarios/cedula/{nacionalidad}/{cedula}) -->
            <div class="bg-surface-50 dark:bg-surface-800/60 p-5 rounded-2xl border border-surface-200 dark:border-surface-700 mb-6">
                <h3 class="text-base font-bold text-surface-900 dark:text-surface-0 m-0 mb-3 flex items-center gap-2">
                    <i class="pi pi-search text-primary"></i>
                    Búsqueda de Funcionario por Cédula
                </h3>

                <div class="grid grid-cols-12 gap-3 max-w-2xl">
                    <div class="col-span-3 sm:col-span-2">
                        <label class="block text-xs font-medium mb-1">Nac.</label>
                        <p-select 
                            [options]="opcionesNacionalidad" 
                            [(ngModel)]="busquedaNacionalidad" 
                            optionLabel="label" 
                            optionValue="value"
                            styleClass="w-full" />
                    </div>
                    <div class="col-span-9 sm:col-span-6">
                        <label class="block text-xs font-medium mb-1">Número de Cédula (1..9 dígitos)</label>
                        <input 
                            pInputText 
                            type="text" 
                            [(ngModel)]="busquedaCedula" 
                            (input)="onCedulaInput($event)"
                            (keyup.enter)="buscarFuncionario()"
                            maxlength="9"
                            inputmode="numeric"
                            placeholder="Ej: 100000003" 
                            class="w-full" />
                    </div>
                    <div class="col-span-12 sm:col-span-4 flex items-end gap-2">
                        <p-button 
                            label="Buscar" 
                            icon="pi pi-search" 
                            severity="primary" 
                            [loading]="buscando"
                            styleClass="w-full sm:w-auto"
                            (onClick)="buscarFuncionario()" />
                        <p-button 
                            *ngIf="busquedaRealizada"
                            label="Limpiar" 
                            severity="secondary" 
                            [text]="true"
                            (onClick)="limpiarBusqueda()" />
                    </div>
                </div>

                <!-- 4.a: Mensaje claro en caso de 404 (No crear automáticamente) -->
                <div *ngIf="busquedaRealizada && !funcionarioEncontrado" class="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 flex items-start gap-3">
                    <i class="pi pi-exclamation-triangle text-xl text-amber-600 mt-0.5"></i>
                    <div>
                        <span class="font-bold block text-sm">Funcionario no encontrado</span>
                        <span class="text-xs">
                            No existe ningún funcionario registrado con la cédula <strong>{{ busquedaNacionalidad }}-{{ busquedaCedulaUltima }}</strong> en el sistema SRCV. Verifique los datos ingresados. No se crearán usuarios automáticamente.
                        </span>
                    </div>
                </div>
            </div>

            <!-- 4.a, 4.b, 4.c: Panel de Datos Básicos y Asignación de Rol / Sala para el Funcionario Encontrado -->
            <div *ngIf="funcionarioEncontrado" class="p-6 rounded-2xl bg-surface-0 dark:bg-surface-900 border-2 border-primary/30 shadow-md mb-6 animate-fadein">
                <div class="flex items-center justify-between pb-3 mb-4 border-b border-surface-200 dark:border-surface-700">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-id-card text-primary text-xl"></i>
                        <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0 m-0">
                            Funcionario: {{ funcionarioEncontrado.nombreCompleto }}
                        </h3>
                    </div>
                    <span class="text-xs bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold px-3 py-1 rounded-full">
                        Localizado en Servidor
                    </span>
                </div>

                <!-- Datos Básicos (nombreCompleto, cedulaCompleta, nombreRol, nombreSala) -->
                <div class="grid grid-cols-12 gap-4 mb-5 text-sm">
                    <div class="col-span-12 sm:col-span-3 bg-surface-50 dark:bg-surface-800 p-3 rounded-xl border border-surface-200 dark:border-surface-700">
                        <span class="text-xs text-muted-color block mb-1">Cédula Completa:</span>
                        <span class="font-mono font-bold text-base text-surface-900 dark:text-surface-0">
                            {{ funcionarioEncontrado.cedulaCompleta || (funcionarioEncontrado.snacionalidad + '-' + funcionarioEncontrado.ncedulaIdent) }}
                        </span>
                    </div>
                    <div class="col-span-12 sm:col-span-3 bg-surface-50 dark:bg-surface-800 p-3 rounded-xl border border-surface-200 dark:border-surface-700">
                        <span class="text-xs text-muted-color block mb-1">Nombre Completo:</span>
                        <span class="font-bold text-surface-900 dark:text-surface-0">{{ funcionarioEncontrado.nombreCompleto }}</span>
                    </div>
                    <div class="col-span-12 sm:col-span-3 bg-surface-50 dark:bg-surface-800 p-3 rounded-xl border border-surface-200 dark:border-surface-700">
                        <span class="text-xs text-muted-color block mb-1">Rol Actual:</span>
                        <span class="font-bold text-primary">{{ funcionarioEncontrado.nombreRol || 'Sin rol' }}</span>
                    </div>
                    <div class="col-span-12 sm:col-span-3 bg-surface-50 dark:bg-surface-800 p-3 rounded-xl border border-surface-200 dark:border-surface-700">
                        <span class="text-xs text-muted-color block mb-1">Sala Actual:</span>
                        <span class="font-bold text-surface-800 dark:text-surface-200">{{ funcionarioEncontrado.nombreSala || 'Sin sala asignada' }}</span>
                    </div>
                </div>

                <!-- 4.b y 4.c: Formulario de Asignación de ROL y SALA -->
                <div class="border-t border-surface-200 dark:border-surface-700 pt-4">
                    <h4 class="text-sm font-bold text-surface-900 dark:text-surface-0 mb-3">
                        Asignación de Rol y Sala de Atención
                    </h4>

                    <div class="grid grid-cols-12 gap-4">
                        <!-- 4.b: Selección de ROL (cargados con GET /Roles) -->
                        <div class="col-span-12 sm:col-span-6">
                            <label class="block text-sm font-medium mb-1">
                                Rol del Funcionario <span class="text-red-500 font-bold">*</span>
                            </label>
                            <p-select 
                                [options]="roles" 
                                [(ngModel)]="rolIdSeleccionado" 
                                optionLabel="sdescripcion" 
                                optionValue="idRol"
                                placeholder="Seleccione un rol"
                                styleClass="w-full" />
                            <div class="text-[11px] text-muted-color mt-1">
                                Roles de negocio: Administrador, Receptor, Funcionario, Coordinador.
                            </div>
                        </div>

                        <!-- 4.c: Si el rol es "Funcionario", select obligatorio de sala (cargadas con GET /Salas) -->
                        <div class="col-span-12 sm:col-span-6" *ngIf="esRolFuncionario">
                            <label class="block text-sm font-medium mb-1">
                                Sala de Atención Asignada <span class="text-red-500 font-bold">*</span>
                            </label>
                            <p-select 
                                [options]="salas" 
                                [(ngModel)]="salaIdSeleccionado" 
                                optionLabel="snombre" 
                                optionValue="idSala"
                                placeholder="Seleccione la sala obligatoria"
                                styleClass="w-full" />
                            <div class="text-[11px] text-primary font-medium mt-1">
                                Obligatorio para Funcionario: Solo verá y gestionará turnos de esta sala.
                            </div>
                        </div>
                    </div>

                    <!-- Botones de Acción -->
                    <div class="flex flex-wrap items-center justify-end gap-3 mt-5 pt-3 border-t border-surface-200 dark:border-surface-700">
                        <p-button 
                            label="Probar Sesión como este Usuario" 
                            icon="pi pi-sign-in" 
                            severity="info" 
                            [outlined]="true"
                            (onClick)="iniciarSesionComoUsuario(funcionarioEncontrado)" />

                        <p-button 
                            label="Guardar Asignación en Backend" 
                            icon="pi pi-check" 
                            severity="primary" 
                            [loading]="guardando"
                            (onClick)="guardarAsignacion()" />
                    </div>
                </div>
            </div>

            <!-- Tabla de Funcionarios Activos (GET /Funcionarios?soloActivos=true) -->
            <div class="mt-4">
                <div class="flex items-center justify-between pb-3 mb-3">
                    <h3 class="text-base font-bold text-surface-900 dark:text-surface-0 m-0">
                        Funcionarios Registrados en el Sistema ({{ funcionariosLista.length }})
                    </h3>
                </div>

                <p-table 
                    #dt 
                    [value]="funcionariosLista" 
                    [paginator]="true" 
                    [rows]="10" 
                    [rowsPerPageOptions]="[10, 25, 50]"
                    [globalFilterFields]="['cedulaCompleta', 'nombreCompleto', 'nombreRol', 'nombreSala']"
                    responsiveLayout="scroll"
                    styleClass="p-datatable-striped">
                    
                    <ng-template #header>
                        <tr>
                            <th pSortableColumn="cedulaCompleta" style="min-width: 9rem">
                                Cédula <p-sortIcon field="cedulaCompleta" />
                            </th>
                            <th pSortableColumn="nombreCompleto" style="min-width: 14rem">
                                Funcionario <p-sortIcon field="nombreCompleto" />
                            </th>
                            <th pSortableColumn="nombreRol" style="min-width: 11rem">
                                Rol Asignado <p-sortIcon field="nombreRol" />
                            </th>
                            <th pSortableColumn="nombreSala" style="min-width: 14rem">
                                Sala Asignada <p-sortIcon field="nombreSala" />
                            </th>
                            <th style="min-width: 8rem; text-align: center">Estado</th>
                            <th style="min-width: 11rem; text-align: center">Acciones</th>
                        </tr>
                    </ng-template>

                    <ng-template #body let-f>
                        <tr>
                            <td>
                                <span class="font-mono font-bold text-surface-900 dark:text-surface-0">
                                    {{ f.cedulaCompleta || (f.snacionalidad + '-' + f.ncedulaIdent) }}
                                </span>
                            </td>
                            <td>
                                <div class="font-semibold text-surface-900 dark:text-surface-0">{{ f.nombreCompleto }}</div>
                                <span *ngIf="authService.currentUser()?.idFuncionario === f.idFuncionario" class="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full">
                                    Sesión Actual
                                </span>
                            </td>
                            <td>
                                <span [ngClass]="{
                                    'bg-primary/20 text-primary border border-primary/30': f.nombreRol === 'Administrador',
                                    'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300': f.nombreRol === 'Coordinador',
                                    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': f.nombreRol === 'Funcionario',
                                    'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300': f.nombreRol === 'Receptor'
                                }" class="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider inline-block">
                                    {{ f.nombreRol || 'Sin rol' }}
                                </span>
                            </td>
                            <td>
                                <div *ngIf="f.nombreSala" class="text-xs font-medium text-surface-900 dark:text-surface-0 flex items-center gap-1">
                                    <i class="pi pi-building text-primary text-[11px]"></i>
                                    <span>{{ f.nombreSala }}</span>
                                </div>
                                <span *ngIf="!f.nombreSala && f.nombreRol === 'Funcionario'" class="text-xs text-red-500 font-semibold">
                                    Sin sala asignada
                                </span>
                                <span *ngIf="!f.nombreSala && f.nombreRol !== 'Funcionario'" class="text-xs text-muted-color italic">
                                    Todas las salas (según rol)
                                </span>
                            </td>
                            <td class="text-center">
                                <p-tag [value]="f.benabled ? 'Activo' : 'Inactivo'" [severity]="f.benabled ? 'success' : 'danger'" />
                            </td>
                            <td class="text-center">
                                <div class="flex items-center justify-center gap-1">
                                    <p-button 
                                        icon="pi pi-pencil" 
                                        severity="secondary" 
                                        size="small" 
                                        [outlined]="true"
                                        (onClick)="seleccionarParaEdicion(f)" 
                                        pTooltip="Editar Rol y Sala" />

                                    <p-button 
                                        icon="pi pi-sign-in" 
                                        severity="primary" 
                                        size="small" 
                                        (onClick)="iniciarSesionComoUsuario(f)" 
                                        pTooltip="Iniciar Sesión como este Usuario" />
                                </div>
                            </td>
                        </tr>
                    </ng-template>

                    <ng-template #emptymessage>
                        <tr>
                            <td colspan="6" class="text-center p-6 text-muted-color">
                                No se encontraron funcionarios registrados en la base de datos.
                            </td>
                        </tr>
                    </ng-template>
                </p-table>
            </div>
        </div>
    `
})
export class SgvtiVisitantesComponent implements OnInit {
    busquedaNacionalidad: string = 'V';
    busquedaCedula: string = '';
    busquedaCedulaUltima: string = '';
    busquedaRealizada: boolean = false;
    buscando: boolean = false;
    guardando: boolean = false;

    funcionarioEncontrado: PgFuncionarioResponseDto | null = null;
    rolIdSeleccionado: number | null = null;
    salaIdSeleccionado: number | null = null;

    roles: PgRolResponseDto[] = [];
    salas: PgSalaResponseDto[] = [];
    funcionariosLista: PgFuncionarioResponseDto[] = [];

    opcionesNacionalidad = [
        { label: 'V', value: 'V' },
        { label: 'E', value: 'E' },
        { label: 'J', value: 'J' }
    ];

    constructor(
        public authService: AuthService,
        public sgvtiService: SgvtiService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        this.cargarDatos();
    }

    cargarDatos(): void {
        // Cargar roles (GET /Roles)
        this.sgvtiService.cargarRoles().subscribe(roles => {
            this.roles = roles || [];
            // TODO: Si el catálogo de roles en BD aún no contiene los 4 roles del negocio (Administrador, Receptor, Funcionario, Coordinador),
            // crearlos mediante POST /Roles con { sdescripcion: '...' }
        });

        // Cargar salas (GET /Salas)
        this.sgvtiService.cargarSalas(true).subscribe(salas => {
            this.salas = salas || [];
        });

        // Cargar funcionarios (GET /Funcionarios?soloActivos=true)
        this.sgvtiService.cargarFuncionarios(true).subscribe({
            next: (lista) => {
                this.funcionariosLista = lista || [];
            },
            error: (err) => {
                console.warn('Error al cargar lista de funcionarios desde la API:', err);
                // Fallback a los funcionarios en memoria si la red falla
                this.funcionariosLista = this.authService.funcionarios();
            }
        });
    }

    onCedulaInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const limpio = input.value.replace(/\D/g, '').slice(0, 9);
        input.value = limpio;
        this.busquedaCedula = limpio;
    }

    get esRolFuncionario(): boolean {
        if (!this.rolIdSeleccionado) return false;
        const rol = this.roles.find(r => r.idRol === this.rolIdSeleccionado);
        return rol?.sdescripcion?.toLowerCase() === 'funcionario';
    }

    /**
     * 4.a: Búsqueda por cédula llamando a GET /Funcionarios/cedula/{nacionalidad}/{cedula}
     */
    buscarFuncionario(): void {
        const cedulaNum = parseInt(this.busquedaCedula.replace(/\D/g, ''), 10);
        if (!cedulaNum || isNaN(cedulaNum)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Cédula Requerida',
                detail: 'Ingrese un número de cédula válido (1 a 9 dígitos).'
            });
            return;
        }

        this.buscando = true;
        this.busquedaCedulaUltima = String(cedulaNum);

        this.sgvtiService.buscarFuncionarioPorCedula(this.busquedaNacionalidad, cedulaNum).subscribe({
            next: (funcionario) => {
                this.buscando = false;
                this.busquedaRealizada = true;

                if (funcionario) {
                    this.establecerFuncionarioEncontrado(funcionario);
                } else {
                    this.funcionarioEncontrado = null;
                }
            },
            error: (err) => {
                this.buscando = false;
                this.busquedaRealizada = true;
                this.funcionarioEncontrado = null;
            }
        });
    }

    private establecerFuncionarioEncontrado(f: PgFuncionarioResponseDto): void {
        this.funcionarioEncontrado = f;
        this.rolIdSeleccionado = f.rolId ?? null;
        this.salaIdSeleccionado = f.salaId ?? (this.salas.length > 0 ? this.salas[0].idSala! : null);

        this.messageService.add({
            severity: 'success',
            summary: 'Funcionario Localizado',
            detail: `${f.nombreCompleto} (${f.cedulaCompleta || f.ncedulaIdent})`
        });
    }

    limpiarBusqueda(): void {
        this.busquedaCedula = '';
        this.busquedaCedulaUltima = '';
        this.busquedaRealizada = false;
        this.funcionarioEncontrado = null;
    }

    seleccionarParaEdicion(f: PgFuncionarioResponseDto): void {
        this.busquedaNacionalidad = f.snacionalidad || 'V';
        this.busquedaCedula = f.ncedulaIdent ? String(f.ncedulaIdent) : '';
        this.busquedaCedulaUltima = this.busquedaCedula;
        this.busquedaRealizada = true;
        this.establecerFuncionarioEncontrado(f);
    }

    /**
     * 4.b y 4.c: PUT /Funcionarios/{id} con body PgFuncionarioUpdateDto
     */
    guardarAsignacion(): void {
        if (!this.funcionarioEncontrado || !this.funcionarioEncontrado.idFuncionario) return;

        if (!this.rolIdSeleccionado) {
            this.messageService.add({
                severity: 'error',
                summary: 'Rol Requerido',
                detail: 'Debe seleccionar un rol para el funcionario.'
            });
            return;
        }

        if (this.esRolFuncionario && !this.salaIdSeleccionado) {
            this.messageService.add({
                severity: 'error',
                summary: 'Sala Requerida',
                detail: 'Debe asignar obligatoriamente una sala de atención al funcionario.'
            });
            return;
        }

        this.guardando = true;

        const updateDto: PgFuncionarioUpdateDto = {
            sprimerNombre: this.funcionarioEncontrado.sprimerNombre,
            ssegundoNombre: this.funcionarioEncontrado.ssegundoNombre,
            sprimerApellido: this.funcionarioEncontrado.sprimerApellido,
            ssegundoApellido: this.funcionarioEncontrado.ssegundoApellido,
            rolId: Number(this.rolIdSeleccionado),
            salaId: this.esRolFuncionario ? Number(this.salaIdSeleccionado) : null,
            benabled: this.funcionarioEncontrado.benabled ?? true
        };

        this.sgvtiService.actualizarFuncionario(this.funcionarioEncontrado.idFuncionario, updateDto).subscribe({
            next: (actualizado) => {
                this.guardando = false;
                this.establecerFuncionarioEncontrado(actualizado);

                // Si se actualizó el propio usuario en sesión, refrescar su perfil
                if (this.authService.currentUser()?.idFuncionario === actualizado.idFuncionario) {
                    this.authService.getProfileMe().subscribe();
                }

                this.cargarDatos();

                this.messageService.add({
                    severity: 'success',
                    summary: 'Asignación Guardada',
                    detail: `Rol y sala actualizados con éxito en el servidor para ${actualizado.nombreCompleto}.`
                });
            },
            error: (err) => {
                this.guardando = false;
                const detalle = getApiErrorMessage(err, 'No fue posible actualizar al funcionario en el servidor.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error en Servidor',
                    detail: detalle
                });
            }
        });
    }

    iniciarSesionComoUsuario(f: PgFuncionarioResponseDto): void {
        this.authService.setUsuarioSesion(f);
        this.messageService.add({
            severity: 'info',
            summary: 'Sesión Cambiada',
            detail: `Ahora navegando como ${f.nombreCompleto} (${f.nombreRol})`
        });
    }
}
