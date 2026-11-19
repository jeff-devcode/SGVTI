import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ChartModule } from 'primeng/chart';
import { TooltipModule } from 'primeng/tooltip';
import { Subscription } from 'rxjs';
import { TurnosService } from '@/core/services/turnos.service';
import { LayoutService } from '@/layout/service/layout.service';
import { PgTurnoResponseDto, PgResumenDiarioDto } from '@/core/models/turno.model';
import { SgvtiTicketDialogComponent } from '@/shared/components/ticket-dialog/ticket-dialog.component';
import { AuthService } from '@/core/auth/auth.service';
import { PermissionService } from '@/core/auth/permission.service';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';
import { AppRoutePipe } from '@/core/routing/app-route.pipe';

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
        TooltipModule,
        SgvtiTicketDialogComponent,
        PageHeaderComponent,
        AppRoutePipe
    ],
    templateUrl: './dashboard.component.html'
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
        public turnosService: TurnosService,
        public layoutService: LayoutService,
        public authService: AuthService,
        public permissionService: PermissionService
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
        return this.turnosService.resumenDiario();
    }

    refrescar(): void {
        this.turnosService.obtenerResumenDiario().subscribe(() => {
            this.initCharts();
        });
        this.turnosService.listar().subscribe();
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
        const resumen = this.turnosService.resumenDiario();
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
