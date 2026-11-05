import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { ApiResponse, TurnoPublicoDto, TurnoResponseDto } from '../models/sgvti.models';

@Component({
    selector: 'app-sgvti-pantalla-turnos',
    standalone: true,
    imports: [CommonModule, ButtonModule],
    template: `
        <div class="min-h-[82vh] flex flex-col justify-between">
            <!-- Header de la Pantalla de Turnos -->
            <div class="card mb-4 bg-gradient-to-r from-primary to-primary-600 text-white p-6 rounded-2xl shadow-lg border-none">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div class="flex items-center gap-3">
                        <div class="bg-white/20 p-3 rounded-xl backdrop-blur-md">
                            <i class="pi pi-desktop text-3xl"></i>
                        </div>
                        <div>
                            <h1 class="text-2xl md:text-3xl font-extrabold tracking-wide m-0 text-white">
                                SGVTI &bull; MONITOR DE SALA DE ESPERA
                            </h1>
                            <p class="text-white/80 m-0 text-sm">Sincronizado en tiempo real con el servidor 172.17.1.83</p>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-3xl font-mono font-bold tracking-widest text-white drop-shadow">
                            {{ horaActual }}
                        </div>
                        <div class="text-xs uppercase tracking-wider text-white/80">
                            {{ fechaActual }}
                        </div>
                    </div>
                </div>
            </div>

            <!-- Panel Central: Turno Llamado Actual vs Cola de Espera -->
            <div class="grid grid-cols-12 gap-6 flex-grow">
                <!-- Turno Actual Destacado -->
                <div class="col-span-12 lg:col-span-8 flex flex-col">
                    <div class="card flex-grow flex flex-col justify-center items-center text-center p-8 bg-surface-0 dark:bg-surface-900 border-2 border-primary/30 rounded-2xl shadow-xl relative overflow-hidden">
                        
                        <!-- Etiqueta superior -->
                        <div class="inline-flex items-center gap-2 bg-primary/10 text-primary font-bold px-4 py-1.5 rounded-full text-sm uppercase tracking-wider mb-6" [ngClass]="{'animate-pulse': turnoActual}">
                            <i class="pi pi-volume-up"></i>
                            <span>TURNO LLAMADO AHORA</span>
                        </div>

                        <ng-container *ngIf="turnoActual; else noTurno">
                            <!-- Número de Turno Gigante -->
                            <div class="font-mono text-7xl sm:text-8xl md:text-9xl font-black text-primary tracking-tight mb-4 drop-shadow-sm">
                                {{ turnoActual.codigo }}
                            </div>

                            <div class="mb-4">
                                <span [ngClass]="{
                                    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': !turnoActual.prioridad,
                                    'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': turnoActual.prioridad
                                }" class="text-sm font-bold px-3 py-1 rounded-full uppercase">
                                    {{ turnoActual.prioridad ? 'Atención Prioritaria' : 'Atención General' }}
                                </span>
                            </div>

                            <!-- Destino: Sala a Dirigirse -->
                            <div class="w-full max-w-lg bg-surface-100 dark:bg-surface-800 p-6 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-sm">
                                <span class="text-xs uppercase font-semibold text-muted-color tracking-widest block mb-1">
                                    POR FAVOR DIRÍJASE A:
                                </span>
                                <div class="text-2xl sm:text-3xl font-extrabold text-primary">
                                    {{ turnoActual.sala }}
                                </div>
                                <div class="text-xs text-muted-color mt-2" *ngIf="turnoActual.horaLlamado">
                                    Hora de llamado: {{ turnoActual.horaLlamado | date:'HH:mm:ss' }}
                                </div>
                            </div>

                            <!-- Botón para repetir audio -->
                            <div class="mt-6">
                                <p-button 
                                    label="Repetir Anuncio por Voz" 
                                    icon="pi pi-volume-up" 
                                    severity="primary" 
                                    [outlined]="true"
                                    (onClick)="anunciarVoz(turnoActual)" />
                            </div>
                        </ng-container>

                        <ng-template #noTurno>
                            <div class="py-12">
                                <i class="pi pi-clock text-6xl text-muted-color/50 mb-4 block"></i>
                                <h3 class="text-2xl font-bold text-surface-800 dark:text-surface-200 m-0 mb-2">
                                    Esperando Siguiente Turno
                                </h3>
                                <p class="text-muted-color max-w-md mx-auto">
                                    Por favor permanezca atento a la pantalla y al audio de la sala.
                                </p>
                            </div>
                        </ng-template>
                    </div>
                </div>

                <!-- Cola Lateral: Próximos en Espera de la API -->
                <div class="col-span-12 lg:col-span-4 flex flex-col">
                    <div class="card flex-grow flex flex-col p-6 rounded-2xl shadow-lg">
                        <div class="flex items-center justify-between pb-3 mb-4 border-b border-surface-200 dark:border-surface-700">
                            <div class="flex items-center gap-2">
                                <i class="pi pi-users text-primary text-xl"></i>
                                <h3 class="text-base font-bold text-surface-900 dark:text-surface-0 m-0">
                                    En Espera ({{ colaEspera.length }})
                                </h3>
                            </div>
                            <span class="text-xs text-muted-color font-mono">Cola Actual</span>
                        </div>

                        <div class="flex-grow space-y-3 overflow-y-auto max-h-[500px]">
                            <div 
                                *ngFor="let item of colaEspera; let i = index" 
                                class="p-3.5 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/60 flex items-center justify-between">
                                
                                <div class="flex items-center gap-3">
                                    <span class="font-bold text-xs text-muted-color w-4 text-center">#{{ i + 1 }}</span>
                                    <div>
                                        <div class="font-mono font-bold text-xl text-primary">
                                            {{ item.codigo }}
                                        </div>
                                        <div class="text-xs text-muted-color">
                                            {{ item.sala }}
                                        </div>
                                    </div>
                                </div>

                                <span *ngIf="item.prioridad" class="text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 px-2 py-0.5 rounded">
                                    Prioritario
                                </span>
                            </div>

                            <div *ngIf="colaEspera.length === 0" class="text-center py-10 text-muted-color">
                                <i class="pi pi-check-circle text-3xl mb-2 text-emerald-500 block"></i>
                                <p class="text-sm m-0">No hay turnos pendientes en cola.</p>
                            </div>
                        </div>

                        <div class="pt-4 mt-4 border-t border-surface-200 dark:border-surface-700 flex justify-between items-center text-xs text-muted-color">
                            <span class="flex items-center gap-1.5">
                                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                Conexión en vivo
                            </span>
                            <span>Refresco cada 4s</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class SgvtiPantallaTurnosComponent implements OnInit, OnDestroy {
    horaActual: string = '';
    fechaActual: string = '';
    turnoActual: TurnoPublicoDto | null = null;
    colaEspera: TurnoResponseDto[] = [];

    private ultimoCodigoAnunciado: string = '';
    private timerInterval: any;
    private pollInterval: any;

    constructor(private http: HttpClient) {}

    ngOnInit(): void {
        this.actualizarReloj();
        this.timerInterval = setInterval(() => this.actualizarReloj(), 1000);

        this.cargarDatosPantalla();
        this.pollInterval = setInterval(() => this.cargarDatosPantalla(), 4000);
    }

    ngOnDestroy(): void {
        if (this.timerInterval) clearInterval(this.timerInterval);
        if (this.pollInterval) clearInterval(this.pollInterval);
    }

    private actualizarReloj(): void {
        const ahora = new Date();
        this.horaActual = ahora.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        this.fechaActual = ahora.toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }

    private cargarDatosPantalla(): void {
        // 1. Cargar turno llamado / público
        this.http.get<ApiResponse<TurnoPublicoDto[]>>(`${environment.apiUrl}/Turnos/pantalla-publica`).subscribe({
            next: (res) => {
                const turnos = res.data || [];
                if (turnos.length > 0) {
                    const actual = turnos[0];
                    if (this.turnoActual?.codigo !== actual.codigo) {
                        this.turnoActual = actual;
                        if (this.ultimoCodigoAnunciado !== actual.codigo) {
                            this.anunciarVoz(actual);
                            this.ultimoCodigoAnunciado = actual.codigo;
                        }
                    }
                } else {
                    this.turnoActual = null;
                }
            },
            error: (err) => console.error('Error cargando pantalla pública:', err)
        });

        // 2. Cargar cola de espera
        this.http.get<ApiResponse<TurnoResponseDto[]>>(`${environment.apiUrl}/Turnos/cola-espera`).subscribe({
            next: (res) => {
                this.colaEspera = res.data || [];
            },
            error: (err) => console.error('Error cargando cola de espera:', err)
        });
    }

    anunciarVoz(turno: TurnoPublicoDto): void {
        if ('speechSynthesis' in window) {
            const mensaje = `Turno ${turno.codigo}. Por favor dirigirse a ${turno.sala}.`;
            const utterance = new SpeechSynthesisUtterance(mensaje);
            utterance.lang = 'es-ES';
            utterance.rate = 0.92;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
        }
    }
}
