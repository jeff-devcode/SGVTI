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
import { ConfirmationService, MessageService } from 'primeng/api';
import { SgvtiService } from '../services/sgvti.service';
import { TurnoResponseDto } from '../models/sgvti.models';
import { SgvtiTicketDialogComponent } from '../components/ticket-dialog/ticket-dialog.component';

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
        SgvtiTicketDialogComponent
    ],
    template: `
        <div class="card">
            <!-- Header y Acciones -->
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <i class="pi pi-list-check text-primary text-2xl"></i>
                        <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Control y Monitoreo de Turnos</h1>
                    </div>
                    <p class="text-muted-color m-0 text-sm">
                        Conectado a la API en 172.17.1.83. Gestione el flujo de atención: llamado, atención y finalización.
                    </p>
                </div>
                <div class="flex gap-2">
                    <p-button 
                        label="Nuevo Turno" 
                        icon="pi pi-plus" 
                        severity="primary" 
                        routerLink="/sgvti/solicitudes/nueva" />
                    <p-button 
                        label="Refrescar" 
                        icon="pi pi-refresh" 
                        severity="secondary" 
                        [outlined]="true"
                        (onClick)="sgvtiService.cargarTurnos()" />
                    <p-button 
                        label="Pantalla de Turnos" 
                        icon="pi pi-desktop" 
                        severity="info" 
                        [outlined]="true"
                        routerLink="/sgvti/turnos" />
                </div>
            </div>

            <!-- Filtros Rápidos por Estado -->
            <div class="flex flex-wrap items-center gap-2 mb-4 pb-4 border-b border-surface-200 dark:border-surface-700">
                <button 
                    (click)="filtroEstado = 'TODOS'" 
                    [ngClass]="filtroEstado === 'TODOS' ? 'bg-primary text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                    class="px-4 py-2 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors">
                    Todos ({{ sgvtiService.turnos().length }})
                </button>
                <button 
                    (click)="filtroEstado = 'EnEspera'" 
                    [ngClass]="filtroEstado === 'EnEspera' ? 'bg-amber-500 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                    class="px-4 py-2 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-amber-300"></span>
                    En Espera ({{ sgvtiService.turnosEnEspera().length }})
                </button>
                <button 
                    (click)="filtroEstado = 'Llamado'" 
                    [ngClass]="filtroEstado === 'Llamado' ? 'bg-blue-600 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                    class="px-4 py-2 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-blue-300"></span>
                    Llamados
                </button>
                <button 
                    (click)="filtroEstado = 'EnAtencion'" 
                    [ngClass]="filtroEstado === 'EnAtencion' ? 'bg-emerald-600 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                    class="px-4 py-2 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-emerald-300"></span>
                    En Atención ({{ sgvtiService.turnosEnAtencion().length }})
                </button>
                <button 
                    (click)="filtroEstado = 'Atendido'" 
                    [ngClass]="filtroEstado === 'Atendido' ? 'bg-surface-600 text-white' : 'bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300'"
                    class="px-4 py-2 rounded-lg text-sm font-medium border-none cursor-pointer transition-colors flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-surface-400"></span>
                    Atendidos ({{ sgvtiService.turnosAtendidos().length }})
                </button>
            </div>

            <!-- Tabla de PrimeNG con datos del backend -->
            <p-table 
                #dt 
                [value]="turnosFiltrados" 
                [paginator]="true" 
                [rows]="10" 
                [rowsPerPageOptions]="[10, 20, 50]"
                [globalFilterFields]="['codigo', 'nombreVisitante', 'documentoVisitante', 'sala', 'motivoVisita', 'funcionario']"
                responsiveLayout="scroll"
                styleClass="p-datatable-striped">
                
                <ng-template #caption>
                    <div class="flex items-center justify-between flex-wrap gap-3">
                        <span class="text-lg font-semibold text-surface-900 dark:text-surface-0">
                            Listado de Turnos ({{ turnosFiltrados.length }})
                        </span>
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
                        <th pSortableColumn="codigo" style="min-width: 7rem">
                            Código <p-sortIcon field="codigo" />
                        </th>
                        <th pSortableColumn="nombreVisitante" style="min-width: 14rem">
                            Visitante <p-sortIcon field="nombreVisitante" />
                        </th>
                        <th pSortableColumn="sala" style="min-width: 12rem">
                            Sala <p-sortIcon field="sala" />
                        </th>
                        <th pSortableColumn="motivoVisita" style="min-width: 12rem">
                            Motivo & Funcionario <p-sortIcon field="motivoVisita" />
                        </th>
                        <th pSortableColumn="fechaCreacion" style="min-width: 9rem">
                            Hora Registro <p-sortIcon field="fechaCreacion" />
                        </th>
                        <th pSortableColumn="estado" style="min-width: 8rem">
                            Estado <p-sortIcon field="estado" />
                        </th>
                        <th style="min-width: 13rem; text-align: center">Acciones de Flujo</th>
                    </tr>
                </ng-template>

                <ng-template #body let-t>
                    <tr>
                        <!-- Turno / Código -->
                        <td>
                            <div class="font-mono font-bold text-base text-primary bg-primary/10 px-2.5 py-1 rounded-md inline-block">
                                {{ t.codigo }}
                            </div>
                            <div *ngIf="t.prioridad" class="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                                Prioritario
                            </div>
                        </td>

                        <!-- Visitante -->
                        <td>
                            <div class="font-semibold text-surface-900 dark:text-surface-0">
                                {{ t.nombreVisitante }}
                            </div>
                            <div class="text-xs text-muted-color flex items-center gap-1">
                                <i class="pi pi-id-card text-[10px]"></i>
                                <span>{{ t.documentoVisitante }}</span>
                            </div>
                        </td>

                        <!-- Sala -->
                        <td>
                            <div class="font-medium text-surface-900 dark:text-surface-0">{{ t.sala }}</div>
                        </td>

                        <!-- Motivo & Funcionario -->
                        <td>
                            <div class="text-sm font-medium">{{ t.motivoVisita }}</div>
                            <div class="text-xs text-muted-color" *ngIf="t.funcionario">
                                <span class="font-semibold">Atiende:</span> {{ t.funcionario }}
                            </div>
                            <div *ngIf="t.observaciones" class="text-xs text-surface-500 italic truncate max-w-[200px]" [title]="t.observaciones">
                                {{ t.observaciones }}
                            </div>
                        </td>

                        <!-- Horas de ciclo -->
                        <td>
                            <div class="text-xs font-medium">{{ t.fechaCreacion | date:'HH:mm:ss' }}</div>
                            <div *ngIf="t.horaInicioAtencion" class="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                Inició: {{ t.horaInicioAtencion | date:'HH:mm:ss' }}
                            </div>
                            <div *ngIf="t.horaFinalizacion" class="text-[11px] text-surface-500">
                                Fin: {{ t.horaFinalizacion | date:'HH:mm:ss' }}
                            </div>
                        </td>

                        <!-- Estado -->
                        <td>
                            <p-tag 
                                [value]="t.estadoDescripcion || t.estado" 
                                [severity]="getSeverity(t.estadoDescripcion || t.estado)" />
                        </td>

                        <!-- Acciones -->
                        <td class="text-center">
                            <div class="flex items-center justify-center gap-1">
                                <!-- 1. Llamar (Si está en espera) -->
                                <p-button 
                                    *ngIf="t.estado === 'EnEspera' || t.estadoDescripcion === 'EnEspera'"
                                    icon="pi pi-volume-up" 
                                    severity="info" 
                                    size="small"
                                    (onClick)="abrirModalLlamar(t)" 
                                    pTooltip="Llamar Turno en Pantalla" 
                                    tooltipPosition="top" />

                                <!-- 2. Iniciar Atención (Si está llamado o en espera) -->
                                <p-button 
                                    *ngIf="t.estado === 'Llamado' || t.estadoDescripcion === 'Llamado' || t.estado === 'EnEspera' || t.estadoDescripcion === 'EnEspera'"
                                    icon="pi pi-play" 
                                    severity="success" 
                                    size="small"
                                    (onClick)="iniciarAtencion(t)" 
                                    pTooltip="Iniciar Atención" 
                                    tooltipPosition="top" />

                                <!-- 3. Finalizar Atención (Si está en atención) -->
                                <p-button 
                                    *ngIf="t.estado === 'EnAtencion' || t.estadoDescripcion === 'EnAtencion'"
                                    icon="pi pi-check" 
                                    severity="warn" 
                                    size="small"
                                    (onClick)="finalizarAtencion(t)" 
                                    pTooltip="Finalizar Trámite" 
                                    tooltipPosition="top" />

                                <!-- 4. No Presentado (Si fue llamado) -->
                                <p-button 
                                    *ngIf="t.estado === 'Llamado' || t.estadoDescripcion === 'Llamado'"
                                    icon="pi pi-user-minus" 
                                    severity="danger" 
                                    size="small"
                                    [outlined]="true"
                                    (onClick)="marcarNoPresentado(t)" 
                                    pTooltip="Marcar No Presentado" 
                                    tooltipPosition="top" />

                                <!-- 5. Reimprimir Ticket -->
                                <p-button 
                                    icon="pi pi-print" 
                                    severity="secondary" 
                                    size="small"
                                    [outlined]="true"
                                    (onClick)="abrirTicket(t)" 
                                    pTooltip="Ver / Imprimir Ticket" 
                                    tooltipPosition="top" />
                            </div>
                        </td>
                    </tr>
                </ng-template>

                <ng-template #emptymessage>
                    <tr>
                        <td colspan="7" class="text-center p-6 text-muted-color">
                            <i class="pi pi-inbox text-4xl mb-2 block"></i>
                            No se encontraron turnos con el filtro seleccionado.
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <!-- Diálogo para Llamar Turno -->
        <p-dialog 
            [(visible)]="modalLlamarVisible" 
            [modal]="true" 
            [style]="{ width: '420px', maxWidth: '95vw' }"
            header="Llamar Turno a Pantalla">
            <div class="space-y-4 pt-2" *ngIf="turnoSeleccionado">
                <div class="bg-primary/10 p-3 rounded-lg flex items-center justify-between">
                    <div>
                        <span class="text-xs text-muted-color block">Turno a convocar:</span>
                        <span class="text-xl font-bold font-mono text-primary">{{ turnoSeleccionado.codigo }}</span>
                    </div>
                    <span class="font-medium text-sm">{{ turnoSeleccionado.nombreVisitante }}</span>
                </div>

                <div>
                    <label class="block text-sm font-medium mb-1">Funcionario que atiende *</label>
                    <input 
                        pInputText 
                        type="text" 
                        [(ngModel)]="funcionarioLlamado" 
                        placeholder="Ej: Lic. Andrea Gutiérrez" 
                        class="w-full" />
                </div>
            </div>
            <ng-template #footer>
                <div class="flex justify-end gap-2 pt-2">
                    <p-button label="Cancelar" severity="secondary" [text]="true" (onClick)="modalLlamarVisible = false" />
                    <p-button label="Anunciar y Llamar" icon="pi pi-volume-up" severity="primary" (onClick)="confirmarLlamado()" />
                </div>
            </ng-template>
        </p-dialog>

        <!-- Diálogo del Ticket -->
        <app-sgvti-ticket-dialog 
            [(visible)]="modalTicketVisible" 
            [turno]="turnoSeleccionado"
            [showNuevaBtn]="false" />
    `
})
export class SgvtiControlSolicitudesComponent implements OnInit {
    filtroEstado: string = 'TODOS';
    modalTicketVisible: boolean = false;
    modalLlamarVisible: boolean = false;
    turnoSeleccionado: TurnoResponseDto | null = null;
    funcionarioLlamado: string = 'Lic. Andrea Gutiérrez';

    constructor(
        public sgvtiService: SgvtiService,
        private messageService: MessageService,
        private confirmationService: ConfirmationService
    ) {}

    ngOnInit(): void {
        this.sgvtiService.cargarTurnos();
    }

    get turnosFiltrados(): TurnoResponseDto[] {
        const todos = this.sgvtiService.turnos();
        if (this.filtroEstado === 'TODOS') return todos;
        return todos.filter(t => t.estado === this.filtroEstado || t.estadoDescripcion === this.filtroEstado);
    }

    onGlobalFilter(table: any, event: Event): void {
        table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    getSeverity(estado: string | number): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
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

    abrirModalLlamar(t: TurnoResponseDto): void {
        this.turnoSeleccionado = t;
        this.funcionarioLlamado = t.funcionario || 'Lic. Andrea Gutiérrez';
        this.modalLlamarVisible = true;
    }

    confirmarLlamado(): void {
        if (!this.turnoSeleccionado) return;

        this.sgvtiService.llamarTurno(this.turnoSeleccionado.id, this.funcionarioLlamado).subscribe({
            next: (actualizado) => {
                this.modalLlamarVisible = false;
                this.messageService.add({
                    severity: 'success',
                    summary: 'Turno Llamado',
                    detail: `${actualizado.codigo} llamado por ${actualizado.funcionario}`
                });
            },
            error: (err) => {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo registrar el llamado.' });
            }
        });
    }

    iniciarAtencion(t: TurnoResponseDto): void {
        this.sgvtiService.iniciarAtencion(t.id, t.funcionario || undefined).subscribe({
            next: (actualizado) => {
                this.messageService.add({
                    severity: 'success',
                    summary: 'Atención Iniciada',
                    detail: `El turno ${actualizado.codigo} está siendo atendido.`
                });
            },
            error: (err) => {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo iniciar la atención.' });
            }
        });
    }

    finalizarAtencion(t: TurnoResponseDto): void {
        this.confirmationService.confirm({
            message: `¿Desea dar por finalizada la atención del turno ${t.codigo} (${t.nombreVisitante})?`,
            header: 'Finalizar Trámite',
            icon: 'pi pi-check-circle',
            acceptLabel: 'Sí, Finalizar',
            rejectLabel: 'Cancelar',
            accept: () => {
                this.sgvtiService.finalizarAtencion(t.id).subscribe({
                    next: (actualizado) => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Atención Finalizada',
                            detail: `Turno ${actualizado.codigo} concluido con éxito.`
                        });
                    },
                    error: (err) => {
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo finalizar el turno.' });
                    }
                });
            }
        });
    }

    marcarNoPresentado(t: TurnoResponseDto): void {
        this.confirmationService.confirm({
            message: `¿Confirmar que el visitante del turno ${t.codigo} no se presentó al llamado?`,
            header: 'No Presentado',
            icon: 'pi pi-exclamation-triangle',
            acceptLabel: 'Confirmar No Presentado',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-danger',
            accept: () => {
                this.sgvtiService.marcarNoPresentado(t.id).subscribe({
                    next: (actualizado) => {
                        this.messageService.add({
                            severity: 'warn',
                            summary: 'No Presentado',
                            detail: `El turno ${actualizado.codigo} fue registrado como no presentado.`
                        });
                    }
                });
            }
        });
    }

    abrirTicket(t: TurnoResponseDto): void {
        this.turnoSeleccionado = t;
        this.modalTicketVisible = true;
    }
}
