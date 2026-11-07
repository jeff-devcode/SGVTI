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
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SgvtiService } from '../services/sgvti.service';
import { PgTurnoResponseDto, PgTurnoCambioEstadoDto, PgSalaResponseDto } from '../models/sgvti.models';
import { SgvtiTicketDialogComponent } from '../components/ticket-dialog/ticket-dialog.component';
import { AuthService } from '../../../services/auth.service';
import { PermissionService } from '../../../services/permission.service';
import { getApiErrorMessage } from '../../../utils/error.util';

const STORAGE_KEY_CONTADOR = 'sgvti_contador_llamadas';

@Component({
    selector: 'app-sgvti-control-solicitudes',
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
        DialogModule,
        SelectModule,
        TooltipModule,
        SgvtiTicketDialogComponent
    ],
    template: `
        <div class="card">
            <!-- Header y Acciones -->
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <i class="pi pi-list-check text-primary text-2xl"></i>
                        <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">
                            {{ authService.isFuncionario() ? 'Control de Sala - ' + (authService.assignedSalaNombre() || 'Mi Sala') : 'Control y Monitoreo de Solicitudes' }}
                        </h1>
                    </div>
                    <p class="text-muted-color m-0 text-sm">
                        <span *ngIf="authService.isFuncionario()">
                            Sesión iniciada como <strong>{{ authService.currentUser()?.nombreCompleto }}</strong> &bull; Sala asignada: <strong class="text-primary">{{ authService.assignedSalaNombre() || ('Sala #' + authService.assignedSalaId()) }}</strong>
                        </span>
                        <span *ngIf="!authService.isFuncionario()">
                            Gestión del flujo de atención: orden de llegada (FIFO), regla de 3 llamados, atención y finalización de turnos.
                        </span>
                    </p>
                </div>
                <div class="flex flex-wrap gap-2">
                    <!-- Botón FIFO: Llamar al siguiente en estricto orden de llegada -->
                    <p-button 
                        *ngIf="permissionService.can('call_turno')"
                        [label]="etiquetaAccionFIFO"
                        icon="pi pi-volume-up" 
                        severity="primary" 
                        [disabled]="turnosPendientesFIFO.length === 0 || hayAtencionEnCursoEnSala(turnosPendientesFIFO[0])"
                        (onClick)="llamarSiguienteFIFO()"
                        [pTooltip]="hayAtencionEnCursoEnSala(turnosPendientesFIFO[0]) ? 'Finalice la atención actual antes de llamar a otro solicitante.' : 'Llama automáticamente al primer visitante en orden de llegada (FIFO)'"
                        tooltipPosition="bottom" />

                    <p-button 
                        *ngIf="permissionService.can('create_solicitud')"
                        label="Nueva Solicitud" 
                        icon="pi pi-plus-circle" 
                        severity="secondary" 
                        routerLink="/sgvti/solicitudes/nueva" />

                    <p-button 
                        label="Refrescar" 
                        icon="pi pi-refresh" 
                        severity="secondary" 
                        [outlined]="true"
                        (onClick)="cargarDatos()" />

                    <p-button 
                        *ngIf="!authService.isFuncionario()"
                        label="Monitor de Salas" 
                        icon="pi pi-desktop" 
                        severity="info" 
                        [outlined]="true"
                        routerLink="/sgvti/turnos" />
                </div>
            </div>

            <!-- Barra de Filtros: Filtro de Sala (para Admin/Coordinador) y Estados -->
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-surface-200 dark:border-surface-700">
                <!-- Filtros Rápidos por Estado -->
                <div class="flex flex-wrap items-center gap-2">
                    <button 
                        (click)="filtroEstado = 'TODOS'" 
                        [ngClass]="filtroEstado === 'TODOS' ? 'bg-primary text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                        class="px-3.5 py-1.5 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors">
                        Todos ({{ turnosFiltradosPorSala.length }})
                    </button>
                    <button 
                        (click)="filtroEstado = 'EnEspera'" 
                        [ngClass]="filtroEstado === 'EnEspera' ? 'bg-amber-500 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                        class="px-3.5 py-1.5 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full bg-amber-300"></span>
                        En Espera ({{ turnosEnEsperaCount }})
                    </button>
                    <button 
                        (click)="filtroEstado = 'Llamado'" 
                        [ngClass]="filtroEstado === 'Llamado' ? 'bg-blue-600 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                        class="px-3.5 py-1.5 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full bg-blue-300"></span>
                        Llamados ({{ turnosLlamadosCount }})
                    </button>
                    <button 
                        (click)="filtroEstado = 'EnAtencion'" 
                        [ngClass]="filtroEstado === 'EnAtencion' ? 'bg-emerald-600 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                        class="px-3.5 py-1.5 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full bg-emerald-300"></span>
                        En Atención ({{ turnosEnAtencionCount }})
                    </button>
                    <button 
                        (click)="filtroEstado = 'Atendido'" 
                        [ngClass]="filtroEstado === 'Atendido' ? 'bg-surface-600 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                        class="px-3.5 py-1.5 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full bg-surface-400"></span>
                        Atendidos
                    </button>
                    <button 
                        (click)="filtroEstado = 'NoPresentado'" 
                        [ngClass]="filtroEstado === 'NoPresentado' ? 'bg-red-600 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                        class="px-3.5 py-1.5 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full bg-red-300"></span>
                        No Presentados
                    </button>
                </div>

                <!-- Selector de Sala: inyecta automáticamente salaId si es Funcionario, o permite seleccionar a Admin/Coordinador -->
                <div class="flex items-center gap-2">
                    <span class="text-xs font-semibold text-muted-color">Sala:</span>
                    <div *ngIf="authService.isFuncionario()" class="px-3 py-1.5 bg-primary/10 text-primary font-bold rounded-lg text-xs border border-primary/20">
                        <i class="pi pi-lock text-[10px] mr-1"></i>{{ authService.assignedSalaNombre() || ('Sala #' + authService.assignedSalaId()) }}
                    </div>
                    <p-select
                        *ngIf="!authService.isFuncionario()"
                        [options]="opcionesSalas"
                        [(ngModel)]="filtroSalaSeleccionada"
                        (onChange)="onCambioFiltroSala()"
                        optionLabel="label"
                        optionValue="value"
                        placeholder="Filtrar por Sala"
                        styleClass="w-56 text-xs" />
                </div>
            </div>

            <!-- Tabla de Turnos (GET /Turnos) filtrados por sala del usuario -->
            <p-table 
                #dt 
                [value]="turnosFiltrados" 
                [paginator]="true" 
                [rows]="10" 
                [rowsPerPageOptions]="[10, 20, 50]"
                [globalFilterFields]="['scodigo', 'nombreVisitante', 'documentoVisitante', 'nombreSala', 'nombreFuncionario']"
                responsiveLayout="scroll"
                styleClass="p-datatable-striped">
                
                <ng-template #caption>
                    <div class="flex items-center justify-between flex-wrap gap-3">
                        <div class="flex items-center gap-2">
                            <span class="text-lg font-semibold text-surface-900 dark:text-surface-0">
                                Listado de Turnos y Solicitudes ({{ turnosFiltrados.length }})
                            </span>
                            <span *ngIf="turnosPendientesFIFO.length > 0" class="text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 px-2.5 py-0.5 rounded-full font-semibold">
                                Próximo en cola FIFO: <strong>{{ turnosPendientesFIFO[0].scodigo }}</strong> ({{ turnosPendientesFIFO[0].nombreVisitante }})
                            </span>
                        </div>
                        <div class="flex items-center gap-2">
                            <p-iconfield>
                                <p-inputicon styleClass="pi pi-search" />
                                <input 
                                    pInputText 
                                    type="text" 
                                    (input)="onGlobalFilter(dt, $event)" 
                                    placeholder="Buscar código, cédula, nombre..." 
                                    class="w-64" />
                            </p-iconfield>
                            <p-button 
                                icon="pi pi-file-excel" 
                                severity="secondary" 
                                [outlined]="true" 
                                (onClick)="dt.exportCSV()" 
                                pTooltip="Exportar a CSV" />
                        </div>
                    </div>
                </ng-template>

                <ng-template #header>
                    <tr>
                        <th pSortableColumn="scodigo" style="min-width: 7rem">
                            Código <p-sortIcon field="scodigo" />
                        </th>
                        <th pSortableColumn="nombreVisitante" style="min-width: 14rem">
                            Visitante <p-sortIcon field="nombreVisitante" />
                        </th>
                        <th *ngIf="!authService.isFuncionario()" pSortableColumn="nombreSala" style="min-width: 12rem">
                            Sala <p-sortIcon field="nombreSala" />
                        </th>
                        <th pSortableColumn="dfechaCreadoEn" style="min-width: 9rem">
                            Llegada (FIFO) <p-sortIcon field="dfechaCreadoEn" />
                        </th>
                        <th style="min-width: 8rem; text-align: center">
                            Llamados
                        </th>
                        <th pSortableColumn="estado" style="min-width: 8rem">
                            Estado <p-sortIcon field="estado" />
                        </th>
                        <th style="min-width: 13rem; text-align: center">Acciones de Flujo</th>
                    </tr>
                </ng-template>

                <ng-template #body let-t>
                    <tr>
                        <!-- Turno / Código (scodigo) -->
                        <td>
                            <div class="font-mono font-bold text-base text-primary bg-primary/10 px-2.5 py-1 rounded-md inline-block">
                                {{ t.scodigo || ('#' + t.idTurno) }}
                            </div>
                            <div *ngIf="t.sprioridad === 'Prioritario'" class="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                                Prioritario
                            </div>
                        </td>

                        <!-- Visitante (nombreVisitante & documentoVisitante) -->
                        <td>
                            <div class="font-semibold text-surface-900 dark:text-surface-0">
                                {{ t.nombreVisitante }}
                            </div>
                            <div class="text-xs text-muted-color flex items-center gap-1">
                                <i class="pi pi-id-card text-[10px]"></i>
                                <span>{{ t.documentoVisitante }}</span>
                            </div>
                        </td>

                        <!-- Sala (nombreSala) -->
                        <td *ngIf="!authService.isFuncionario()">
                            <div class="font-medium text-surface-900 dark:text-surface-0">
                                {{ t.nombreSala || ('Sala ' + t.salaId) }}
                            </div>
                        </td>

                        <!-- Horas de ciclo / Orden de llegada (dfechaCreadoEn) -->
                        <td>
                            <div class="text-xs font-medium">{{ (t.dfechaCreadoEn || t.dfechaCreacion) | date:'HH:mm:ss' }}</div>
                            <div *ngIf="t.dfechaInicioAtencionEn" class="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                Inició: {{ t.dfechaInicioAtencionEn | date:'HH:mm:ss' }}
                            </div>
                            <div *ngIf="t.dfechaFinalizadoEn" class="text-[11px] text-surface-500">
                                Fin: {{ t.dfechaFinalizadoEn | date:'HH:mm:ss' }}
                            </div>
                        </td>

                        <!-- 2.c: Contador de Llamados (Regla de 3 llamados máx) -->
                        <td class="text-center">
                            <span [ngClass]="{
                                'bg-surface-100 text-surface-700 dark:bg-surface-800 dark:text-surface-300': getLlamadas(t.idTurno) === 0,
                                'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': getLlamadas(t.idTurno) === 1,
                                'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': getLlamadas(t.idTurno) === 2,
                                'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 font-bold': getLlamadas(t.idTurno) >= 3
                            }" class="text-xs px-2.5 py-1 rounded-full font-mono inline-block">
                                {{ getLlamadas(t.idTurno) }} / 3
                            </span>
                        </td>

                        <!-- Estado -->
                        <td>
                            <p-tag 
                                [value]="getEstadoLabel(t.estado)" 
                                [severity]="getSeverity(t.estado)" />
                        </td>

                        <!-- Acciones -->
                        <td class="text-center">
                            <div class="flex items-center justify-center gap-1">
                                <!-- 2.b: Botón Llamar: toma AUTOMÁTICAMENTE el idFuncionario del usuario en sesión (/Profile/me) sin preguntar ni mostrar input -->
                                <p-button 
                                    *ngIf="(t.estado === 'EnEspera' || t.estado === 'Llamado') && permissionService.can('call_turno') && puedeLlamarTurno(t)"
                                    icon="pi pi-volume-up" 
                                    severity="info" 
                                    size="small"
                                    [disabled]="hayAtencionEnCursoEnSala(t)"
                                    (onClick)="ejecutarLlamadoAutomatico(t)" 
                                    [pTooltip]="hayAtencionEnCursoEnSala(t) ? 'Finalice la atención actual antes de llamar a otro solicitante.' : (getLlamadas(t.idTurno) >= 3 ? 'Marcar No Asistió (4/4)' : 'Llamar turno (' + (getLlamadas(t.idTurno) + 1) + '/3)')" 
                                    tooltipPosition="top" />

                                <!-- Iniciar Atención: PUT /Turnos/{id}/iniciar-atencion -->
                                <p-button 
                                    *ngIf="t.estado === 'Llamado' && permissionService.can('call_turno') && puedeLlamarTurno(t)"
                                    icon="pi pi-play" 
                                    severity="success" 
                                    size="small"
                                    [disabled]="hayAtencionEnCursoEnSala(t)"
                                    (onClick)="iniciarAtencion(t)" 
                                    [pTooltip]="hayAtencionEnCursoEnSala(t) ? 'Finalice la atención actual antes de iniciar otra.' : 'Iniciar Atención'" 
                                    tooltipPosition="top" />

                                <!-- Finalizar Atención: PUT /Turnos/{id}/finalizar -->
                                <p-button 
                                    *ngIf="t.estado === 'EnAtencion' && permissionService.can('call_turno')"
                                    icon="pi pi-check" 
                                    severity="warn" 
                                    size="small"
                                    (onClick)="finalizarAtencion(t)" 
                                    pTooltip="Finalizar Trámite" 
                                    tooltipPosition="top" />

                                <!-- Marcar No Presentado: PUT /Turnos/{id}/no-presentado -->
                                <p-button 
                                    *ngIf="t.estado === 'Llamado' && permissionService.can('call_turno') && !authService.isFuncionario()"
                                    icon="pi pi-user-minus" 
                                    severity="danger" 
                                    size="small" 
                                    [outlined]="true"
                                    (onClick)="marcarNoPresentado(t)" 
                                    pTooltip="Marcar No Presentado" 
                                    tooltipPosition="top" />

                                <!-- Ver Comprobante -->
                                <p-button 
                                    icon="pi pi-file" 
                                    severity="secondary" 
                                    size="small" 
                                    [outlined]="true"
                                    (onClick)="abrirComprobante(t)" 
                                    pTooltip="Ver Comprobante" 
                                    tooltipPosition="top" />
                            </div>
                        </td>
                    </tr>
                </ng-template>

                <ng-template #emptymessage>
                    <tr>
                        <td colspan="8" class="text-center p-6 text-muted-color">
                            <i class="pi pi-inbox text-4xl mb-2 block"></i>
                            No se encontraron turnos con el filtro seleccionado para esta sala.
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <!-- Diálogo del Comprobante -->
        <app-sgvti-ticket-dialog 
            [(visible)]="modalComprobanteVisible" 
            [turno]="turnoSeleccionado"
            [showNuevaBtn]="false" />
    `
})
export class SgvtiControlSolicitudesComponent implements OnInit {
    filtroEstado: string = 'TODOS';
    filtroSalaSeleccionada: string = 'TODAS';
    modalComprobanteVisible: boolean = false;
    turnoSeleccionado: PgTurnoResponseDto | null = null;

    // 2.c: Registro de contador de llamadas por idTurno (máximo 3) persistido localmente
    contadorLlamadas: Record<number, number> = {};

    opcionesSalas: { label: string; value: string }[] = [
        { label: 'Todas las Salas', value: 'TODAS' }
    ];

    constructor(
        public sgvtiService: SgvtiService,
        public authService: AuthService,
        public permissionService: PermissionService,
        private messageService: MessageService,
        private confirmationService: ConfirmationService
    ) {}

    ngOnInit(): void {
        this.cargarContadoresAlmacenados();
        this.cargarSalasDisponibles();
        this.cargarDatos();
    }

    private cargarContadoresAlmacenados(): void {
        if (typeof window !== 'undefined' && window.localStorage) {
            const raw = localStorage.getItem(STORAGE_KEY_CONTADOR);
            if (raw) {
                try {
                    this.contadorLlamadas = JSON.parse(raw);
                } catch {
                    this.contadorLlamadas = {};
                }
            }
        }
    }

    private persistirContadores(): void {
        if (typeof window !== 'undefined' && window.localStorage) {
            localStorage.setItem(STORAGE_KEY_CONTADOR, JSON.stringify(this.contadorLlamadas));
        }
    }

    cargarSalasDisponibles(): void {
        this.sgvtiService.cargarSalas(true).subscribe(salas => {
            this.opcionesSalas = [
                { label: 'Todas las Salas', value: 'TODAS' },
                ...salas.map(s => ({
                    label: s.snombre || `Sala #${s.idSala}`,
                    value: s.idSala ? String(s.idSala) : (s.snombre || '')
                }))
            ];
        });
    }

    /**
     * 2.a: Filtrado por sala del usuario en sesión
     * Si el rol es Funcionario, se inyecta automáticamente su salaId desde /Profile/me
     */
    cargarDatos(): void {
        const salaId = this.authService.assignedSalaId();
        if (this.authService.isFuncionario()) {
            if (salaId) {
                this.sgvtiService.cargarTurnos(undefined, salaId);
            }
        } else if (this.filtroSalaSeleccionada && this.filtroSalaSeleccionada !== 'TODAS') {
            this.sgvtiService.cargarTurnos(undefined, this.filtroSalaSeleccionada);
        } else {
            this.sgvtiService.cargarTurnos();
        }
    }

    onCambioFiltroSala(): void {
        this.cargarDatos();
    }

    /**
     * Turnos filtrados según la sala
     */
    get turnosFiltradosPorSala(): PgTurnoResponseDto[] {
        const todos = this.sgvtiService.turnos();
        const user = this.authService.currentUser();

        if (this.authService.isFuncionario()) {
            const miSalaId = this.authService.assignedSalaId();
            if (!miSalaId) return [];
            return todos.filter(t =>
                Number(t.salaId) === Number(miSalaId) ||
                (!!user?.nombreSala && t.nombreSala === user.nombreSala)
            );
        }

        if (this.filtroSalaSeleccionada && this.filtroSalaSeleccionada !== 'TODAS') {
            return todos.filter(t => String(t.salaId) === this.filtroSalaSeleccionada || t.nombreSala === this.filtroSalaSeleccionada);
        }

        return todos;
    }

    /**
     * Filtra además por el tab de estado seleccionado
     */
    get turnosFiltrados(): PgTurnoResponseDto[] {
        const base = this.turnosFiltradosPorSala;
        if (this.filtroEstado === 'TODOS') return base;
        return base.filter(t => t.estado === this.filtroEstado);
    }

    /**
     * 2.c: Lista ordenada estrictamente por llegada (FIFO) mediante dfechaCreadoEn asc
     */
    get turnosPendientesFIFO(): PgTurnoResponseDto[] {
        return this.turnosFiltradosPorSala
            .filter(t => t.estado === 'EnEspera' || t.estado === 'Llamado')
            .sort((a, b) => {
                const prioridadA = this.esPrioritario(a) ? 1 : 0;
                const prioridadB = this.esPrioritario(b) ? 1 : 0;
                if (prioridadA !== prioridadB) {
                    return prioridadB - prioridadA;
                }

                const rawDateA = a.dfechaCreadoEn || a.dfechaCreacion;
                const rawDateB = b.dfechaCreadoEn || b.dfechaCreacion;
                const dateA = rawDateA ? new Date(rawDateA).getTime() : Number.NaN;
                const dateB = rawDateB ? new Date(rawDateB).getTime() : Number.NaN;
                if (Number.isFinite(dateA) && Number.isFinite(dateB) && dateA !== dateB) {
                    return dateA - dateB;
                }
                return (a.nnumero || a.idTurno || 0) - (b.nnumero || b.idTurno || 0);
            });
    }

    get etiquetaAccionFIFO(): string {
        const siguiente = this.turnosPendientesFIFO[0];
        if (siguiente && this.getLlamadas(siguiente.idTurno) >= 3) {
            return 'Marcar No Asistió (4/4)';
        }
        return 'Llamar Siguiente (FIFO)';
    }

    puedeLlamarTurno(turno: PgTurnoResponseDto): boolean {
        if (!this.authService.isFuncionario() || this.esPrioritario(turno)) return true;
        return this.turnosPendientesFIFO[0]?.idTurno === turno.idTurno;
    }

    hayAtencionEnCursoEnSala(turno?: PgTurnoResponseDto): boolean {
        if (!turno) return false;
        return this.turnosFiltradosPorSala.some(actual =>
            actual.estado === 'EnAtencion' &&
            actual.idTurno !== turno.idTurno &&
            this.perteneceAMismaSala(actual, turno)
        );
    }

    private perteneceAMismaSala(a: PgTurnoResponseDto, b: PgTurnoResponseDto): boolean {
        if (a.salaId != null && b.salaId != null) {
            return Number(a.salaId) === Number(b.salaId);
        }
        return !!a.nombreSala && !!b.nombreSala &&
            a.nombreSala.trim().toLocaleLowerCase('es') === b.nombreSala.trim().toLocaleLowerCase('es');
    }

    private esPrioritario(turno: PgTurnoResponseDto): boolean {
        return turno.sprioridad?.trim().toLowerCase() === 'prioritario';
    }

    get turnosEnEsperaCount(): number {
        return this.turnosFiltradosPorSala.filter(t => t.estado === 'EnEspera').length;
    }

    get turnosLlamadosCount(): number {
        return this.turnosFiltradosPorSala.filter(t => t.estado === 'Llamado').length;
    }

    get turnosEnAtencionCount(): number {
        return this.turnosFiltradosPorSala.filter(t => t.estado === 'EnAtencion').length;
    }

    getLlamadas(turnoId?: number): number {
        if (!turnoId) return 0;
        return this.contadorLlamadas[turnoId] || 0;
    }

    onGlobalFilter(table: any, event: Event): void {
        table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    getSeverity(estado?: string | null): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
        switch (estado) {
            case 'EnEspera':
                return 'warn';
            case 'Llamado':
                return 'info';
            case 'EnAtencion':
                return 'success';
            case 'Atendido':
                return 'secondary';
            case 'NoPresentado':
            case 'Cancelado':
                return 'danger';
            default:
                return 'info';
        }
    }

    getEstadoLabel(estado?: string | null): string {
        const estadoNormalizado = (estado || 'EnEspera').replace(/[\s_-]/g, '').toLowerCase();
        switch (estadoNormalizado) {
            case 'enespera':
                return 'En Espera';
            case 'llamado':
                return 'Llamado';
            case 'enatencion':
                return 'En Atención';
            case 'atendido':
                return 'Atendido';
            case 'nopresentado':
                return 'No Presentado';
            case 'cancelado':
                return 'Cancelado';
            default:
                return estado || 'En Espera';
        }
    }

    /**
     * 2.c: Llamar al siguiente visitante en estricto orden de llegada (FIFO)
     */
    llamarSiguienteFIFO(): void {
        const pendientes = this.turnosPendientesFIFO;
        if (pendientes.length === 0) {
            this.messageService.add({
                severity: 'info',
                summary: 'Cola Vacía',
                detail: 'No hay visitantes en espera en este momento para la sala.'
            });
            return;
        }

        const siguiente = pendientes[0];
        if (this.hayAtencionEnCursoEnSala(siguiente)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Atención en curso',
                detail: 'Finalice la atención actual antes de llamar a otro solicitante.'
            });
            return;
        }
        this.ejecutarLlamadoAutomatico(siguiente);
    }

    /**
     * 2.b y 2.c: Botón "Llamar":
     * - Toma AUTOMÁTICAMENTE el idFuncionario del usuario en sesión (GET /Profile/me).
     * - Llama PUT /Turnos/{id}/llamar con PgTurnoCambioEstadoDto: { funcionarioId, detalle: null, motivo: null }.
     * - Contador de llamadas: al llegar a 3 llamados sin presentarse, llama automáticamente a PUT /Turnos/{id}/no-presentado.
     */
    ejecutarLlamadoAutomatico(t: PgTurnoResponseDto): void {
        if (!t.idTurno) return;

        if (this.hayAtencionEnCursoEnSala(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Atención en curso',
                detail: 'Finalice la atención actual antes de llamar a otro solicitante.'
            });
            return;
        }

        if (!this.puedeLlamarTurno(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Orden de llegada',
                detail: 'Debe atender primero al visitante que llegó antes en su sala.'
            });
            return;
        }

        const funcionarioId = this.authService.idFuncionario() || 1;
        const llamadasPrevias = this.getLlamadas(t.idTurno);
        const numeroLlamado = llamadasPrevias + 1;
        const maximosLlamados = 3;

        if (llamadasPrevias >= maximosLlamados) {
            const dtoNoPresentado: PgTurnoCambioEstadoDto = {
                funcionarioId,
                detalle: `Visitante no asistió después de ${maximosLlamados} llamados`,
                motivo: `No presentado tras ${maximosLlamados} convocatorias consecutivas`
            };

            this.sgvtiService.marcarNoPresentado(t.idTurno, dtoNoPresentado).subscribe({
                next: (actualizado) => {
                    delete this.contadorLlamadas[t.idTurno!];
                    this.persistirContadores();

                    this.messageService.add({
                        severity: 'warn',
                        summary: 'Visitante No Asistió',
                        detail: `El solicitante ${t.nombreVisitante} (${t.scodigo}) fue llamado ${maximosLlamados} veces sin presentarse. Se marcó como "No Presentado".`
                    });
                    this.cargarDatos();
                },
                error: (err) => {
                    const detalle = getApiErrorMessage(err, 'Error al marcar como no presentado');
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: detalle });
                }
            });
            return;
        }

        // El cuarto intento del funcionario marca el turno como no presentado.
        const dtoLlamar: PgTurnoCambioEstadoDto = {
            funcionarioId,
            detalle: null,
            motivo: null
        };

        this.sgvtiService.llamarTurno(t.idTurno, dtoLlamar).subscribe({
            next: (actualizado) => {
                this.contadorLlamadas[t.idTurno!] = numeroLlamado;
                this.persistirContadores();
                this.anunciarLlamado(actualizado, t);
                this.messageService.add({
                    severity: 'success',
                    summary: `Llamado Registrado (${numeroLlamado}/3)`,
                    detail: `Turno ${actualizado.scodigo || t.scodigo} (${actualizado.nombreVisitante || t.nombreVisitante}) llamado a ${actualizado.nombreSala || t.nombreSala}.`
                });
                this.cargarDatos();
            },
            error: (err) => {
                const detalle = getApiErrorMessage(err, 'No se pudo comunicar el llamado al servidor.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error en Llamado',
                    detail: detalle
                });
            }
        });
    }

    private anunciarLlamado(turno: PgTurnoResponseDto, turnoOriginal: PgTurnoResponseDto): void {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

        const codigo = turno.scodigo || turnoOriginal.scodigo;
        if (!codigo) return;

        const nombre = turno.nombreVisitante || turnoOriginal.nombreVisitante || 'visitante';
        const sala = turno.nombreSala || turnoOriginal.nombreSala || 'su sala de atención';
        const mensaje = `Llamando al número ${codigo}. ${nombre}. Por favor, diríjase a ${sala}.`;
        const anuncio = new SpeechSynthesisUtterance(mensaje);
        anuncio.lang = 'es-ES';
        anuncio.rate = 0.92;

        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(anuncio);
    }

    /**
     * Iniciar atención: PUT /Turnos/{id}/iniciar-atencion
     */
    iniciarAtencion(t: PgTurnoResponseDto): void {
        if (!t.idTurno) return;
        if (t.estado !== 'Llamado') {
            this.messageService.add({
                severity: 'warn',
                summary: 'Turno no llamado',
                detail: 'Primero debe llamar al solicitante antes de iniciar la atención.'
            });
            return;
        }
        if (this.hayAtencionEnCursoEnSala(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Atención en curso',
                detail: 'Finalice la atención actual antes de iniciar otra atención.'
            });
            return;
        }
        if (!this.puedeLlamarTurno(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Orden de llegada',
                detail: 'Debe atender primero al visitante que llegó antes en su sala.'
            });
            return;
        }
        const funcionarioId = this.authService.idFuncionario() || 1;
        const dto: PgTurnoCambioEstadoDto = {
            funcionarioId,
            detalle: null,
            motivo: null
        };

        this.sgvtiService.iniciarAtencion(t.idTurno, dto).subscribe({
            next: (actualizado) => {
                delete this.contadorLlamadas[t.idTurno!];
                this.persistirContadores();

                this.messageService.add({
                    severity: 'success',
                    summary: 'Atención Iniciada',
                    detail: `El turno ${actualizado.scodigo || t.scodigo} está siendo atendido.`
                });
                this.cargarDatos();
            },
            error: (err) => {
                const detalle = getApiErrorMessage(err, 'No se pudo iniciar la atención.');
                this.messageService.add({ severity: 'error', summary: 'Error', detail: detalle });
            }
        });
    }

    /**
     * Finalizar atención: PUT /Turnos/{id}/finalizar
     */
    finalizarAtencion(t: PgTurnoResponseDto): void {
        if (!t.idTurno) return;
        const funcionarioId = this.authService.idFuncionario() || 1;

        this.confirmationService.confirm({
            message: `¿Desea dar por finalizada la atención del turno ${t.scodigo} (${t.nombreVisitante})?`,
            header: 'Finalizar Trámite',
            icon: 'pi pi-check-circle',
            acceptLabel: 'Sí, Finalizar',
            rejectLabel: 'Cancelar',
            accept: () => {
                const dto: PgTurnoCambioEstadoDto = {
                    funcionarioId,
                    detalle: null,
                    motivo: null
                };

                this.sgvtiService.finalizarAtencion(t.idTurno!, dto).subscribe({
                    next: (actualizado) => {
                        delete this.contadorLlamadas[t.idTurno!];
                        this.persistirContadores();

                        this.messageService.add({
                            severity: 'success',
                            summary: 'Atención Finalizada',
                            detail: `Turno ${actualizado.scodigo || t.scodigo} concluido con éxito.`
                        });
                        this.cargarDatos();
                    },
                    error: (err) => {
                        const detalle = getApiErrorMessage(err, 'No se pudo finalizar el turno.');
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: detalle });
                    }
                });
            }
        });
    }

    /**
     * Marcar No Presentado manualmente: PUT /Turnos/{id}/no-presentado
     */
    marcarNoPresentado(t: PgTurnoResponseDto): void {
        if (!t.idTurno) return;
        const funcionarioId = this.authService.idFuncionario() || 1;

        this.confirmationService.confirm({
            message: `¿Confirmar que el visitante del turno ${t.scodigo} (${t.nombreVisitante}) no se presentó?`,
            header: 'Marcar No Presentado',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Confirmar No Presentado',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-danger',
            accept: () => {
                const dto: PgTurnoCambioEstadoDto = {
                    funcionarioId,
                    detalle: 'No presentado manual',
                    motivo: 'Solicitante no se presentó al llamado'
                };

                this.sgvtiService.marcarNoPresentado(t.idTurno!, dto).subscribe({
                    next: (actualizado) => {
                        delete this.contadorLlamadas[t.idTurno!];
                        this.persistirContadores();

                        this.messageService.add({
                            severity: 'warn',
                            summary: 'No Presentado',
                            detail: `El turno ${actualizado.scodigo || t.scodigo} fue registrado como no presentado.`
                        });
                        this.cargarDatos();
                    },
                    error: (err) => {
                        const detalle = getApiErrorMessage(err, 'Error al marcar como no presentado.');
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: detalle });
                    }
                });
            }
        });
    }

    abrirComprobante(t: PgTurnoResponseDto): void {
        this.turnoSeleccionado = t;
        this.modalComprobanteVisible = true;
    }
}
