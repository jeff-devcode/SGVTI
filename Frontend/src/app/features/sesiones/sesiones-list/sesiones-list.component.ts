import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { FuncionariosService } from '../../../core/services/funcionarios.service';
import { RolesService } from '../../../core/services/roles.service';
import { SalasService } from '../../../core/services/salas.service';
import { AuthService } from '../../../core/services/auth.service';
import { PgFuncionarioResponseDto, PgFuncionarioUpdateDto } from '../../../core/models/funcionario.model';
import { PgRolResponseDto } from '../../../core/models/rol.model';
import { PgSalaResponseDto } from '../../../core/models/sala.model';
import { SesionesBuscarCedulaComponent } from '../sesion-buscar-cedula/sesion-buscar-cedula.component';
import { SesionFormComponent } from '../sesion-form/sesion-form.component';
import { getApiErrorMessage } from '../../../utils/error.util';

@Component({
    selector: 'app-sesiones-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        TagModule,
        SelectModule,
        DialogModule,
        TooltipModule,
        SesionesBuscarCedulaComponent,
        SesionFormComponent
    ],
    template: `
        <div class="card">
            <!-- Header con Título y Botón Nuevo Funcionario -->
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <i class="pi pi-users text-primary text-2xl"></i>
                        <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">
                            Administración de Sesiones de Usuario
                        </h1>
                    </div>
                    <p class="text-muted-color m-0 text-sm">
                        Gestión centralizada de cuentas de funcionarios, asignación institucional de roles y vinculación a salas de atención.
                    </p>
                </div>

                <div class="flex items-center gap-3">
                    <p-button
                        label="Refrescar"
                        icon="pi pi-refresh"
                        severity="secondary"
                        [outlined]="true"
                        [loading]="cargando()"
                        (onClick)="cargarDatos()" />

                    <p-button
                        label="Nuevo Funcionario"
                        icon="pi pi-user-plus"
                        severity="primary"
                        (onClick)="abrirModalNuevo()" />
                </div>
            </div>

            <!-- Barra de Filtros (Búsqueda global en cliente, Filtro Rol, Filtro Sala) -->
            <div class="p-4 bg-surface-50 dark:bg-surface-800/40 rounded-xl border border-surface-200 dark:border-surface-700 mb-5">
                <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                    <!-- Búsqueda rápida por texto -->
                    <div class="md:col-span-5">
                        <p-iconfield iconPosition="left" class="w-full">
                            <p-inputicon class="pi pi-search" />
                            <input
                                pInputText
                                type="text"
                                [ngModel]="filtroTexto()"
                                (ngModelChange)="filtroTexto.set($event)"
                                placeholder="Buscar por cédula, nombre o apellido..."
                                class="w-full" />
                        </p-iconfield>
                    </div>

                    <!-- Filtro por Rol -->
                    <div class="md:col-span-3">
                        <p-select
                            [options]="opcionesFiltroRol()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="filtroRolId()"
                            (ngModelChange)="filtroRolId.set($event)"
                            placeholder="Todos los roles"
                            class="w-full"
                            [style]="{ width: '100%' }" />
                    </div>

                    <!-- Filtro por Sala -->
                    <div class="md:col-span-3">
                        <p-select
                            [options]="opcionesFiltroSala()"
                            optionLabel="label"
                            optionValue="value"
                            [ngModel]="filtroSalaId()"
                            (ngModelChange)="filtroSalaId.set($event)"
                            placeholder="Todas las salas"
                            class="w-full"
                            [style]="{ width: '100%' }" />
                    </div>

                    <!-- Botón Limpiar Filtros -->
                    <div class="md:col-span-1 flex justify-end">
                        <p-button
                            icon="pi pi-filter-slash"
                            severity="secondary"
                            [outlined]="true"
                            (onClick)="limpiarFiltros()"
                            pTooltip="Limpiar filtros" />
                    </div>
                </div>
            </div>

            <!-- Tabla de Funcionarios -->
            <p-table
                [value]="funcionariosFiltrados()"
                [paginator]="true"
                [rows]="10"
                [rowsPerPageOptions]="[5, 10, 20, 50]"
                [loading]="cargando()"
                [rowHover]="true"
                responsiveLayout="stack"
                breakpoint="960px"
                currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} funcionarios"
                [showCurrentPageReport]="true">

                <ng-template pTemplate="header">
                    <tr>
                        <th pSortableColumn="cedulaCompleta" style="min-width: 140px">
                            Cédula <p-sortIcon field="cedulaCompleta" />
                        </th>
                        <th pSortableColumn="nombreCompleto" style="min-width: 220px">
                            Funcionario <p-sortIcon field="nombreCompleto" />
                        </th>
                        <th pSortableColumn="nombreRol" style="min-width: 150px">
                            Rol <p-sortIcon field="nombreRol" />
                        </th>
                        <th pSortableColumn="nombreSala" style="min-width: 180px">
                            Sala Asignada <p-sortIcon field="nombreSala" />
                        </th>
                        <th pSortableColumn="benabled" style="min-width: 120px" class="text-center">
                            Estado <p-sortIcon field="benabled" />
                        </th>
                        <th pSortableColumn="dfechaCreacion" style="min-width: 140px">
                            Registro <p-sortIcon field="dfechaCreacion" />
                        </th>
                        <th style="min-width: 170px" class="text-center">Acciones</th>
                    </tr>
                </ng-template>

                <ng-template pTemplate="body" let-funcionario>
                    <tr>
                        <!-- Cédula -->
                        <td>
                            <span class="p-column-title font-bold md:hidden">Cédula: </span>
                            <span class="font-mono font-semibold text-surface-900 dark:text-surface-0">
                                {{ funcionario.cedulaCompleta || (funcionario.snacionalidad + '-' + funcionario.ncedulaIdent) }}
                            </span>
                        </td>

                        <!-- Funcionario -->
                        <td>
                            <span class="p-column-title font-bold md:hidden">Funcionario: </span>
                            <div>
                                <span class="font-semibold text-surface-900 dark:text-surface-0 block">
                                    {{ funcionario.nombreCompleto || (funcionario.sprimerNombre + ' ' + funcionario.sprimerApellido) }}
                                </span>
                                <span class="text-xs text-muted-color">ID: #{{ funcionario.idFuncionario }}</span>
                            </div>
                        </td>

                        <!-- Rol -->
                        <td>
                            <span class="p-column-title font-bold md:hidden">Rol: </span>
                            <p-tag
                                [value]="funcionario.nombreRol || 'Sin rol'"
                                [severity]="getRolSeverity(funcionario.nombreRol)" />
                        </td>

                        <!-- Sala Asignada -->
                        <td>
                            <span class="p-column-title font-bold md:hidden">Sala: </span>
                            <div *ngIf="funcionario.nombreSala" class="flex items-center gap-1.5 text-sm text-surface-700 dark:text-surface-300">
                                <i class="pi pi-building text-primary text-xs"></i>
                                <span>{{ funcionario.nombreSala }}</span>
                            </div>
                            <span *ngIf="!funcionario.nombreSala" class="text-xs text-muted-color italic">
                                N/A (Sin sala)
                            </span>
                        </td>

                        <!-- Estado -->
                        <td class="text-center">
                            <span class="p-column-title font-bold md:hidden">Estado: </span>
                            <p-tag
                                [value]="funcionario.benabled ? 'Activo' : 'Inactivo'"
                                [severity]="funcionario.benabled ? 'success' : 'danger'"
                                [rounded]="true" />
                        </td>

                        <!-- Fecha de Registro -->
                        <td>
                            <span class="p-column-title font-bold md:hidden">Registro: </span>
                            <span class="text-sm text-surface-700 dark:text-surface-300">
                                {{ funcionario.dfechaCreacion ? (funcionario.dfechaCreacion | date:'dd/MM/yyyy') : '—' }}
                            </span>
                        </td>

                        <!-- Acciones -->
                        <td class="text-center">
                            <span class="p-column-title font-bold md:hidden">Acciones: </span>
                            <div class="flex items-center justify-center gap-2">
                                <!-- Botón Editar -->
                                <p-button
                                    icon="pi pi-pencil"
                                    severity="secondary"
                                    [text]="true"
                                    [rounded]="true"
                                    [disabled]="esAccionRestringida(funcionario)"
                                    [pTooltip]="obtenerTooltipRestriccion(funcionario, 'Editar')"
                                    (onClick)="abrirModalEdicion(funcionario)" />
                                <p-button
                                    [icon]="funcionario.benabled ? 'pi pi-ban' : 'pi pi-check-circle'"
                                    [severity]="funcionario.benabled ? 'danger' : 'success'"
                                    [text]="true"
                                    [rounded]="true"
                                    [disabled]="esAccionRestringida(funcionario)"
                                    [pTooltip]="obtenerTooltipRestriccion(funcionario, funcionario.benabled ? 'Inhabilitar usuario' : 'Habilitar usuario')"
                                    [attr.aria-label]="funcionario.benabled ? 'Inhabilitar usuario' : 'Habilitar usuario'"
                                    (onClick)="confirmarToggleEstado(funcionario)" />
                                <p-button
                                    *ngIf="puedeRestablecerContrasena()"
                                    icon="pi pi-key"
                                    severity="warn"
                                    [text]="true"
                                    [rounded]="true"
                                    pTooltip="Restablecer contraseña"
                                    aria-label="Restablecer contraseña"
                                    (onClick)="confirmarRestablecerContrasena(funcionario)" />
                            </div>
                        </td>
                    </tr>
                </ng-template>

                <ng-template pTemplate="emptymessage">
                    <tr>
                        <td colspan="7" class="text-center py-8">
                            <div class="flex flex-col items-center justify-center text-muted-color">
                                <i class="pi pi-users text-4xl mb-3"></i>
                                <span class="font-medium text-base">No se encontraron funcionarios</span>
                                <span class="text-xs mt-1">Pruebe ajustando los filtros de búsqueda o registre un nuevo usuario.</span>
                            </div>
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <!-- Modal Búsqueda de Cédula + Flujo de Alta Condicional -->
        <p-dialog
            header="Búsqueda y Registro de Funcionario"
            [(visible)]="modalNuevoVisible"
            [modal]="true"
            [style]="{ width: '90vw', maxWidth: '780px' }"
            [draggable]="false"
            [resizable]="false"
            (onHide)="cerrarModalNuevo()">
            <app-sesiones-buscar-cedula
                *ngIf="modalNuevoVisible"
                (funcionarioCreado)="onNuevoFuncionarioRegistrado($event)"
                (funcionarioActualizado)="onFuncionarioActualizado($event)"
                (cancelar)="cerrarModalNuevo()" />
        </p-dialog>

        <!-- Modal de Edición Directa -->
        <p-dialog
            header="Editar Datos del Funcionario"
            [(visible)]="modalEdicionVisible"
            [modal]="true"
            [style]="{ width: '90vw', maxWidth: '680px' }"
            [draggable]="false"
            [resizable]="false">
            <app-sesion-form
                *ngIf="modalEdicionVisible && funcionarioSeleccionado"
                modo="edicion"
                [funcionario]="funcionarioSeleccionado"
                (guardado)="onFuncionarioActualizado($event)"
                (cancelar)="modalEdicionVisible = false" />
        </p-dialog>

        <p-dialog
            header="Contraseña restablecida"
            [(visible)]="modalRestablecimientoVisible"
            [modal]="true"
            [closable]="true"
            [draggable]="false"
            [resizable]="false"
            [style]="{ width: '90vw', maxWidth: '480px' }">
            <div class="flex flex-col items-center text-center gap-4 py-2">
                <span class="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                    <i class="pi pi-check text-2xl"></i>
                </span>
                <div>
                    <h2 class="text-lg font-bold text-surface-900 dark:text-surface-0 mb-1">Restablecimiento completado</h2>
                    <p class="text-sm text-muted-color m-0">
                        La contraseña de <strong>{{ funcionarioRestablecido }}</strong> ahora es:
                    </p>
                </div>
                <div class="w-full rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 px-4 py-3">
                    <code class="text-lg font-bold tracking-wide text-primary">{{ contrasenaTemporal }}</code>
                </div>
                <p class="text-xs text-amber-700 dark:text-amber-300 m-0">
                    Comparta esta clave de forma segura. El usuario deberá cambiarla al iniciar sesión.
                </p>
                <p-button label="Entendido" icon="pi pi-check" (onClick)="modalRestablecimientoVisible = false" />
            </div>
        </p-dialog>

    `
})
export class SesionesListComponent implements OnInit {
    private funcionariosService = inject(FuncionariosService);
    private rolesService = inject(RolesService);
    private salasService = inject(SalasService);
    private authService = inject(AuthService);
    private confirmationService = inject(ConfirmationService);
    private messageService = inject(MessageService);

    cargando = signal<boolean>(false);
    funcionarios = signal<PgFuncionarioResponseDto[]>([]);
    roles = signal<PgRolResponseDto[]>([]);
    salas = signal<PgSalaResponseDto[]>([]);

    filtroTexto = signal('');
    filtroRolId = signal<number | null>(null);
    filtroSalaId = signal<number | null>(null);

    modalNuevoVisible: boolean = false;
    modalEdicionVisible: boolean = false;
    modalRestablecimientoVisible = false;
    funcionarioRestablecido = '';
    readonly contrasenaTemporal = AuthService.DEFAULT_RESET_PASSWORD;
    funcionarioSeleccionado: PgFuncionarioResponseDto | null = null;

    // Filtro reactivo en cliente
    funcionariosFiltrados = computed(() => {
        let lista = this.funcionarios();
        const texto = this.normalizarTexto(this.filtroTexto());

        if (texto) {
            lista = lista.filter(f => {
                const campos = [
                    f.cedulaCompleta,
                    f.snacionalidad,
                    f.ncedulaIdent,
                    f.nombreCompleto,
                    f.sprimerNombre,
                    f.ssegundoNombre,
                    f.sprimerApellido,
                    f.ssegundoApellido,
                    f.nombreRol,
                    f.nombreSala
                ];
                return campos.some(valor => this.normalizarTexto(String(valor ?? '')).includes(texto));
            });
        }

        const rolId = this.filtroRolId();
        if (rolId !== null) {
            lista = lista.filter(f => Number(f.rolId) === Number(rolId));
        }

        const salaId = this.filtroSalaId();
        if (salaId !== null) {
            lista = lista.filter(f => Number(f.salaId) === Number(salaId));
        }

        return lista;
    });

    opcionesFiltroRol = computed(() => {
        const opts = [{ label: 'Todos los roles', value: null as number | null }];
        for (const r of this.roles()) {
            opts.push({ label: r.sdescripcion || `Rol #${r.idRol}`, value: Number(r.idRol) });
        }
        return opts;
    });

    opcionesFiltroSala = computed(() => {
        const opts = [{ label: 'Todas las salas', value: null as number | null }];
        for (const s of this.salas()) {
            opts.push({ label: s.snombre || `Sala #${s.idSala}`, value: Number(s.idSala) });
        }
        return opts;
    });

    ngOnInit(): void {
        this.cargarDatos();
        this.cargarCatalogos();
    }

    cargarDatos(): void {
        this.cargando.set(true);
        this.funcionariosService.listar(false).subscribe({
            next: (data) => {
                this.funcionarios.set(data || []);
                this.cargando.set(false);
            },
            error: (err) => {
                this.cargando.set(false);
                const mensaje = getApiErrorMessage(err, 'Error al cargar el listado de funcionarios.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: mensaje
                });
            }
        });
    }

    private cargarCatalogos(): void {
        this.rolesService.listar().subscribe({
            next: (data) => this.roles.set(data || []),
            error: (err) => console.error('Error al cargar roles:', err)
        });

        this.salasService.listar(false).subscribe({
            next: (data) => this.salas.set(data || []),
            error: (err) => console.error('Error al cargar salas:', err)
        });
    }

    limpiarFiltros(): void {
        this.filtroTexto.set('');
        this.filtroRolId.set(null);
        this.filtroSalaId.set(null);
    }

    private normalizarTexto(valor: string): string {
        return valor
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase();
    }

    getRolSeverity(nombreRol?: string): 'info' | 'success' | 'warn' | 'danger' | 'secondary' {
        if (!nombreRol) return 'secondary';
        const r = nombreRol.toLowerCase();
        if (r.includes('admin')) return 'danger';
        if (r.includes('coordinador')) return 'warn';
        if (r.includes('funcionario')) return 'info';
        if (r.includes('receptor')) return 'success';
        return 'secondary';
    }

    esAccionRestringida(f: PgFuncionarioResponseDto): boolean {
        const currentRole = this.authService.userRole()?.toLowerCase();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRole === 'coordinador') {
            // No puede modificarse a sí mismo
            if (f.idFuncionario === currentUserId) return true;
            // No puede modificar administradores
            if (f.nombreRol?.toLowerCase() === 'administrador') return true;
        }

        return false;
    }

    obtenerTooltipRestriccion(f: PgFuncionarioResponseDto, accion: string): string {
        const currentRole = this.authService.userRole()?.toLowerCase();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRole === 'coordinador') {
            if (f.idFuncionario === currentUserId) {
                return 'No puedes modificar tu propia cuenta';
            }
            if (f.nombreRol?.toLowerCase() === 'administrador') {
                return 'No tienes permisos sobre cuentas Administrador';
            }
        }

        return accion;
    }

    puedeRestablecerContrasena(): boolean {
        return this.authService.isAdmin();
    }

    abrirModalNuevo(): void {
        this.modalNuevoVisible = true;
    }

    cerrarModalNuevo(): void {
        this.modalNuevoVisible = false;
    }

    abrirModalEdicion(f: PgFuncionarioResponseDto): void {
        this.funcionarioSeleccionado = { ...f };
        this.modalEdicionVisible = true;
    }

    confirmarToggleEstado(f: PgFuncionarioResponseDto): void {
        if (!f.idFuncionario || this.esAccionRestringida(f)) return;

        const nuevoEstado = !f.benabled;
        const accion = nuevoEstado ? 'habilitar' : 'inhabilitar';
        const nombre = f.nombreCompleto || `${f.sprimerNombre} ${f.sprimerApellido}`;
        const dto: PgFuncionarioUpdateDto = {
            sprimerNombre: f.sprimerNombre,
            ssegundoNombre: f.ssegundoNombre ?? null,
            sprimerApellido: f.sprimerApellido,
            ssegundoApellido: f.ssegundoApellido ?? null,
            rolId: f.rolId,
            salaId: f.salaId,
            benabled: nuevoEstado
        };

        this.confirmationService.confirm({
            message: `¿Está seguro de que desea ${accion} la cuenta de "${nombre}" (${f.cedulaCompleta})?`,
            header: `Confirmar ${nuevoEstado ? 'Habilitación' : 'Inhabilitación'}`,
            icon: nuevoEstado ? 'pi pi-check-circle text-green-500' : 'pi pi-exclamation-triangle text-red-500',
            acceptLabel: nuevoEstado ? 'Sí, Habilitar' : 'Sí, Inhabilitar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: nuevoEstado ? 'p-button-success' : 'p-button-danger',
            rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
            accept: () => {
                this.funcionariosService.actualizar(f.idFuncionario!, dto).subscribe({
                    next: (actualizado) => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Estado Actualizado',
                            detail: `La cuenta de ${nombre} ha sido ${nuevoEstado ? 'habilitada' : 'inhabilitada'}.`
                        });
                        this.cargarDatos();
                    },
                    error: (err) => {
                        const detalle = getApiErrorMessage(err, 'No se pudo actualizar el estado de la cuenta.');
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: detalle
                        });
                    }
                });
            }
        });
    }

    confirmarRestablecerContrasena(f: PgFuncionarioResponseDto): void {
        if (!this.authService.isAdmin() || !f.idFuncionario) return;

        const nombre = f.nombreCompleto || `${f.sprimerNombre ?? ''} ${f.sprimerApellido ?? ''}`.trim();
        this.confirmationService.confirm({
            message: `Se restablecerá la contraseña de "${nombre}" (${f.cedulaCompleta || 'sin cédula'}). El sistema te asignará la contraseña predeterminada. ¿Deseas continuar?`,
            header: 'Confirmar restablecimiento de contraseña',
            icon: 'pi pi-exclamation-triangle text-amber-500',
            acceptLabel: 'Sí, restablecer',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-warn',
            rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
            accept: () => {
                this.funcionariosService.restablecerContrasena(f.idFuncionario!).subscribe({
                    next: resultado => {
                        if (!resultado.success) {
                            this.messageService.add({
                                severity: 'error',
                                summary: 'No se pudo restablecer',
                                detail: resultado.mensaje || 'El sistema no pudo restablecer la contraseña.'
                            });
                            return;
                        }

                        this.messageService.add({
                            severity: 'success',
                            summary: 'Contraseña restablecida',
                            detail: resultado.mensaje || `Se restableció la contraseña de ${resultado.nombreCompleto || nombre}.`
                        });
                        this.funcionarioRestablecido = resultado.nombreCompleto || nombre;
                        this.modalRestablecimientoVisible = true;
                    },
                    error: err => {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error al restablecer',
                            detail: getApiErrorMessage(err, 'No se pudo restablecer la contraseña.')
                        });
                    }
                });
            }
        });
    }

    onNuevoFuncionarioRegistrado(nuevo: any): void {
        this.cerrarModalNuevo();
        this.cargarDatos();
    }

    onFuncionarioActualizado(actualizado: PgFuncionarioResponseDto): void {
        this.modalEdicionVisible = false;
        this.cerrarModalNuevo();
        this.cargarDatos();
    }
}
