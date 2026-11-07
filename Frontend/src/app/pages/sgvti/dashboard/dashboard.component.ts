import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ChartModule } from 'primeng/chart';
import { Subscription } from 'rxjs';
import { SgvtiService } from '../services/sgvti.service';
import { LayoutService } from '../../../layout/service/layout.service';
import { PgTurnoResponseDto, PgResumenDiarioDto } from '../models/sgvti.models';
import { SgvtiTicketDialogComponent } from '../components/ticket-dialog/ticket-dialog.component';
import { AuthService } from '../../../services/auth.service';

@Component({
    selector: 'app-sgvti-dashboard',
    standalone: true,
    imports: [
        CommonModule,
        RouterModule,
        ButtonModule,
        TableModule,
        TagModule,
        ChartModule,
        SgvtiTicketDialogComponent
    ],
    template: `
        <div class="grid grid-cols-12 gap-6">
            <!-- Barra de Bienvenida y Accesos Rápidos -->
            <div class="col-span-12">
                <div class="card mb-0 bg-gradient-to-r from-surface-0 to-surface-50 dark:from-surface-900 dark:to-surface-800 border-l-4 border-l-primary">
                    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div>
                            <span class="text-xs uppercase font-bold tracking-widest text-primary block mb-1">
                                Panel de Control Principal &bull;
                            </span>
                            <h1 class="text-2xl lg:text-3xl font-extrabold text-surface-900 dark:text-surface-0 m-0">
                                SRCV - Control de Solicitudes y Turnos
                            </h1>
                            <p class="text-muted-color text-sm mt-1 mb-0">
                                Monitoreo en vivo de afluencia, turnos en cola y atención en salas.
                            </p>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <p-button 
                                *ngIf="authService.canCreateSolicitud()"
                                label="Nueva Solicitud" 
                                icon="pi pi-plus-circle" 
                                severity="primary" 
                                size="large"
                                routerLink="/sgvti/solicitudes/nueva" 
                                styleClass="font-bold shadow" />
                            <p-button 
                                *ngIf="!authService.isFuncionario()"
                                label="Monitor de Salas (TV)" 
                                icon="pi pi-desktop" 
                                severity="info" 
                                [outlined]="true"
                                routerLink="/sgvti/turnos" />
                            <p-button 
                                *ngIf="puedeVerEstadisticas"
                                icon="pi pi-refresh" 
                                severity="secondary" 
                                [outlined]="true"
                                (onClick)="refrescar()" 
                                pTooltip="Refrescar Datos del Servidor" />
                        </div>
                    </div>
                </div>
            </div>

            <!-- Métricas Clave (4 Tarjetas Sakai) conectadas a GET /Turnos/resumen-diario -->
            <!-- 1. Total Turnos Hoy -->
            <div *ngIf="puedeVerEstadisticas" class="col-span-12 sm:col-span-6 xl:col-span-3">
                <div class="card mb-0">
                    <div class="flex justify-between mb-3">
                        <div>
                            <span class="block text-muted-color font-medium mb-1">Total Turnos Hoy</span>
                            <div class="text-surface-900 dark:text-surface-0 font-bold text-2xl">
                                {{ resumen?.totalTurnos || 0 }}
                            </div>
                        </div>
                        <div class="flex items-center justify-center bg-blue-100 dark:bg-blue-900/30 rounded-xl w-12 h-12">
                            <i class="pi pi-file-edit text-blue-600 dark:text-blue-400 text-xl font-bold"></i>
                        </div>
                    </div>
                    <span class="text-blue-600 dark:text-blue-400 font-semibold text-xs">Total emitidos </span>
                    <span class="text-muted-color text-xs">en la jornada</span>
                </div>
            </div>

            <!-- 2. En Espera -->
            <div *ngIf="puedeVerEstadisticas" class="col-span-12 sm:col-span-6 xl:col-span-3">
                <div class="card mb-0">
                    <div class="flex justify-between mb-3">
                        <div>
                            <span class="block text-muted-color font-medium mb-1">En Sala de Espera</span>
                            <div class="text-surface-900 dark:text-surface-0 font-bold text-2xl text-amber-600 dark:text-amber-400">
                                {{ resumen?.enEspera || 0 }}
                            </div>
                        </div>
                        <div class="flex items-center justify-center bg-amber-100 dark:bg-amber-900/30 rounded-xl w-12 h-12">
                            <i class="pi pi-clock text-amber-600 dark:text-amber-400 text-xl font-bold"></i>
                        </div>
                    </div>
                    <span class="text-amber-600 dark:text-amber-400 font-semibold text-xs">Aguardando llamado </span>
                    <span class="text-muted-color text-xs">en recepción</span>
                </div>
            </div>

            <!-- 3. En Atención -->
            <div *ngIf="puedeVerEstadisticas" class="col-span-12 sm:col-span-6 xl:col-span-3">
                <div class="card mb-0">
                    <div class="flex justify-between mb-3">
                        <div>
                            <span class="block text-muted-color font-medium mb-1">En Atención</span>
                            <div class="text-surface-900 dark:text-surface-0 font-bold text-2xl text-emerald-600 dark:text-emerald-400">
                                {{ resumen?.enAtencion || 0 }}
                            </div>
                        </div>
                        <div class="flex items-center justify-center bg-emerald-100 dark:bg-emerald-900/30 rounded-xl w-12 h-12">
                            <i class="pi pi-building text-emerald-600 dark:text-emerald-400 text-xl font-bold"></i>
                        </div>
                    </div>
                    <span class="text-emerald-600 dark:text-emerald-400 font-semibold text-xs">Atendiéndose en salas </span>
                    <span class="text-muted-color text-xs">ahora mismo</span>
                </div>
            </div>

            <!-- 4. Atendidos -->
            <div *ngIf="puedeVerEstadisticas" class="col-span-12 sm:col-span-6 xl:col-span-3">
                <div class="card mb-0">
                    <div class="flex justify-between mb-3">
                        <div>
                            <span class="block text-muted-color font-medium mb-1">Trámites Atendidos</span>
                            <div class="text-surface-900 dark:text-surface-0 font-bold text-2xl">
                                {{ resumen?.atendidos || 0 }}
                            </div>
                        </div>
                        <div class="flex items-center justify-center bg-purple-100 dark:bg-purple-900/30 rounded-xl w-12 h-12">
                            <i class="pi pi-check-circle text-purple-600 dark:text-purple-400 text-xl font-bold"></i>
                        </div>
                    </div>
                    <span class="text-purple-600 dark:text-purple-400 font-semibold text-xs">Concluidos </span>
                    <span class="text-muted-color text-xs">con éxito</span>
                </div>
            </div>

            <!-- Gráfico de Salas de la API SGVTI -->
            <div *ngIf="puedeVerEstadisticas" class="col-span-12 xl:col-span-8">
                <div class="card h-full">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0 m-0">
                            Afluencia de Turnos por Sala
                        </h3>
                        <span class="text-xs text-muted-color">Datos reales del servidor (API SRCV)</span>
                    </div>
                    <div class="h-72">
                        <p-chart type="bar" [data]="chartSalasData" [options]="chartBarOptions" class="h-full" />
                    </div>
                </div>
            </div>

            <!-- Resumen de Estados (Doughnut) -->
            <div *ngIf="puedeVerEstadisticas" class="col-span-12 xl:col-span-4">
                <div class="card h-full">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0 m-0">
                            Estado de la Atención
                        </h3>
                        <span class="text-xs text-muted-color">Distribución</span>
                    </div>
                    <div class="h-72 flex justify-center items-center">
                        <p-chart type="doughnut" [data]="chartEstadosData" [options]="chartDoughnutOptions" class="w-full max-w-[280px]" />
                    </div>
                </div>
            </div>

            <!-- Tabla de Turnos Recientes (GET /Turnos) -->
            <div *ngIf="puedeVerEstadisticas" class="col-span-12">
                <div class="card">
                    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
                        <div>
                            <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0 m-0">
                                Últimos Turnos Emitidos
                            </h3>
                            <span class="text-xs text-muted-color">Registros recientes obtenidos de la base de datos</span>
                        </div>
                        <p-button 
                            *ngIf="!authService.isReceptor()"
                            label="Ver Todo el Control" 
                            icon="pi pi-arrow-right" 
                            iconPos="right" 
                            severity="secondary" 
                            [text]="true" 
                            routerLink="/sgvti/solicitudes" />
                    </div>

                    <p-table 
                        [value]="sgvtiService.turnos().slice(0, 6)" 
                        responsiveLayout="scroll" 
                        styleClass="p-datatable-sm">
                        <ng-template #header>
                            <tr>
                                <th>Código</th>
                                <th>Visitante</th>
                                <th>Documento</th>
                                <th>Sala</th>
                                <th>Hora</th>
                                <th>Estado</th>
                                <th class="text-center">Comprobante</th>
                            </tr>
                        </ng-template>
                        <ng-template #body let-t>
                            <tr>
                                <td>
                                    <span class="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded text-sm">
                                        {{ t.scodigo || ('#' + t.idTurno) }}
                                    </span>
                                </td>
                                <td>
                                    <span class="font-semibold text-sm">{{ t.nombreVisitante }}</span>
                                </td>
                                <td>
                                    <span class="text-xs font-mono">{{ t.documentoVisitante }}</span>
                                </td>
                                <td>
                                    <span class="font-medium text-sm">{{ t.nombreSala || ('Sala ' + t.salaId) }}</span>
                                </td>
                                <td>
                                    <span class="text-xs text-muted-color font-mono">{{ (t.dfechaCreadoEn || t.dfechaCreacion) | date:'HH:mm:ss' }}</span>
                                </td>
                                <td>
                                    <p-tag [value]="t.estado || 'EnEspera'" [severity]="getSeverity(t.estado)" />
                                </td>
                                <td class="text-center">
                                    <p-button 
                                        icon="pi pi-file" 
                                        severity="secondary" 
                                        size="small" 
                                        [text]="true"
                                        (onClick)="verComprobante(t)" 
                                        pTooltip="Ver Comprobante" />
                                </td>
                            </tr>
                        </ng-template>
                    </p-table>
                </div>
            </div>
        </div>

        <app-sgvti-ticket-dialog 
            [(visible)]="modalComprobanteVisible" 
            [turno]="turnoSeleccionado"
            [showNuevaBtn]="false" />
    `
})
export class SgvtiDashboardComponent implements OnInit, OnDestroy {
    get puedeVerEstadisticas(): boolean {
        return this.authService.isAdmin() || this.authService.isCoordinador();
    }

    chartSalasData: any;
    chartEstadosData: any;
    chartBarOptions: any;
    chartDoughnutOptions: any;

    modalComprobanteVisible: boolean = false;
    turnoSeleccionado: PgTurnoResponseDto | null = null;

    private subscription!: Subscription;

    constructor(
        public sgvtiService: SgvtiService,
        public layoutService: LayoutService,
        public authService: AuthService
    ) {}

    ngOnInit(): void {
        this.refrescar();
        this.subscription = this.layoutService.configUpdate$.subscribe(() => {
            this.initCharts();
        });
    }

    ngOnDestroy(): void {
        if (this.subscription) {
            this.subscription.unsubscribe();
        }
    }

    get resumen(): PgResumenDiarioDto | null {
        return this.sgvtiService.resumenDiario();
    }

    refrescar(): void {
        this.sgvtiService.cargarResumenDiario().subscribe(() => {
            this.initCharts();
        });
        this.sgvtiService.cargarTurnos();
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

    initCharts(): void {
        const resumen = this.sgvtiService.resumenDiario();
        const documentStyle = getComputedStyle(document.documentElement);
        const textColor = documentStyle.getPropertyValue('--text-color') || '#495057';
        const textMutedColor = documentStyle.getPropertyValue('--text-color-secondary') || '#6c757d';
        const surfaceBorder = documentStyle.getPropertyValue('--surface-border') || '#e5e7eb';

        // Gráfico de Turnos por Sala desde la API
        const mapaSalas = resumen?.turnosPorSala || {};
        const labelsSalas = Object.keys(mapaSalas);
        const dataSalas = Object.values(mapaSalas);

        this.chartSalasData = {
            labels: labelsSalas.length ? labelsSalas : ['Sala 01', 'Sala 02'],
            datasets: [
                {
                    label: 'Turnos Emitidos',
                    backgroundColor: '#3b82f6',
                    borderColor: '#2563eb',
                    borderRadius: 6,
                    data: dataSalas.length ? dataSalas : [0, 0]
                }
            ]
        };

        this.chartBarOptions = {
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: textColor }
                }
            },
            scales: {
                x: {
                    ticks: { color: textMutedColor },
                    grid: { color: surfaceBorder, drawBorder: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: textMutedColor, stepSize: 1 },
                    grid: { color: surfaceBorder, drawBorder: false }
                }
            }
        };

        // Gráfico Doughnut de Estados
        this.chartEstadosData = {
            labels: ['En Espera', 'En Atención', 'Atendidos', 'No Presentados'],
            datasets: [
                {
                    data: [
                        resumen?.enEspera || 0,
                        resumen?.enAtencion || 0,
                        resumen?.atendidos || 0,
                        resumen?.noPresentados || 0
                    ],
                    backgroundColor: ['#f59e0b', '#10b981', '#64748b', '#ef4444'],
                    hoverBackgroundColor: ['#d97706', '#059669', '#475569', '#dc2626']
                }
            ]
        };

        this.chartDoughnutOptions = {
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: textColor, boxWidth: 12 }
                }
            }
        };
    }

    verComprobante(t: PgTurnoResponseDto): void {
        this.turnoSeleccionado = t;
        this.modalComprobanteVisible = true;
    }
}
