import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { SgvtiService } from '../services/sgvti.service';
import { PgTurnoResponseDto, PgTurnoPublicoDto } from '../models/sgvti.models';

interface SalaEsperaGrupo {
    nombreSala: string;
    salaId?: number;
    totalEnEspera: number;
    turnos: PgTurnoResponseDto[];
}

interface SalaMonitorGrupo {
    nombreSala: string;
    turnoActual: PgTurnoPublicoDto | null;
    turnosEnEspera: PgTurnoResponseDto[];
}

@Component({
    selector: 'app-sgvti-pantalla-turnos',
    standalone: true,
    imports: [CommonModule, ButtonModule, TagModule],
    template: `
        <div class="min-h-[85vh] flex flex-col justify-between">
            <!-- Header del Monitor de Salas -->
            <div class="card mb-4 bg-gradient-to-r from-primary to-primary-700 text-white p-5 rounded-2xl shadow-lg border-none">
                <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div class="flex items-center gap-3">
                        <div class="bg-white/20 p-3 rounded-xl backdrop-blur-md">
                            <i class="pi pi-desktop text-3xl"></i>
                        </div>
                        <div>
                            <h1 class="text-2xl md:text-3xl font-extrabold tracking-wide m-0 text-white">
                                SRCV &bull; MONITOR DE ATENCIÓN Y SALAS
                            </h1>
                            <p class="text-white/80 m-0 text-xs sm:text-sm">
                                Actualización en tiempo real por sala &bull; Llamado por voz y orden de llegada
                            </p>
                        </div>
                    </div>
                    <div class="text-right">
                        <div class="text-2xl sm:text-3xl font-mono font-bold tracking-widest text-white drop-shadow">
                            {{ horaActual }}
                        </div>
                        <div class="text-xs uppercase tracking-wider text-white/80">
                            {{ fechaActual }}
                        </div>
                    </div>
                </div>
            </div>

            <!-- Sección Superior: Turno Actual Llamado & Turnos en Atención (GET /Turnos/pantalla-publica) -->
            <div *ngIf="false" class="grid grid-cols-12 gap-4 mb-4">
                <!-- Turno Actual Destacado (Último Llamado) -->
                <div class="col-span-12 lg:col-span-7 flex flex-col">
                    <div class="card flex-grow flex flex-col justify-center items-center text-center p-6 bg-surface-0 dark:bg-surface-900 border-2 border-primary/40 rounded-2xl shadow-xl relative overflow-hidden">
                        <!-- Etiqueta animada -->
                        <div class="inline-flex items-center gap-2 bg-primary/10 text-primary font-bold px-4 py-1.5 rounded-full text-xs uppercase tracking-wider mb-3 animate-pulse">
                            <i class="pi pi-volume-up"></i>
                            <span>TURNO SIENDO LLAMADO AHORA</span>
                        </div>

                        <ng-container *ngIf="turnoDestacado; else noTurno">
                            <!-- Código Gigante -->
                            <div class="font-mono text-6xl sm:text-7xl md:text-8xl font-black text-primary tracking-tight mb-2 drop-shadow-sm">
                                {{ turnoDestacado.scodigo }}
                            </div>

                            <!-- Nombre y Apellido del ciudadano llamado -->
                            <div class="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-0 mb-3">
                                {{ turnoDestacado.nombreVisitante || 'Ciudadano' }}
                            </div>

                            <div class="mb-3">
                                <span [ngClass]="{
                                    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': turnoDestacado.sprioridad !== 'Prioritario',
                                    'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': turnoDestacado.sprioridad === 'Prioritario'
                                }" class="text-xs font-bold px-3 py-1 rounded-full uppercase">
                                    {{ turnoDestacado.sprioridad === 'Prioritario' ? 'Atención Prioritaria' : 'Atención General' }}
                                </span>
                            </div>

                            <!-- Destino: Sala a dirigirse -->
                            <div class="w-full max-w-lg bg-surface-100 dark:bg-surface-800 p-4 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm">
                                <span class="text-[11px] uppercase font-bold text-muted-color tracking-widest block mb-1">
                                    POR FAVOR DIRÍJASE A:
                                </span>
                                <div class="text-2xl sm:text-3xl font-extrabold text-primary">
                                    {{ turnoDestacado.nombreSala }}
                                </div>
                            </div>

                            <div class="mt-4">
                                <p-button
                                    label="Repetir Llamado por Voz"
                                    icon="pi pi-volume-up"
                                    severity="primary"
                                    [outlined]="true"
                                    size="small"
                                    (onClick)="anunciarVoz(turnoDestacado)" />
                            </div>
                        </ng-container>

                        <ng-template #noTurno>
                            <div class="py-8">
                                <i class="pi pi-clock text-5xl text-muted-color/50 mb-3 block"></i>
                                <h3 class="text-xl font-bold text-surface-800 dark:text-surface-200 m-0 mb-1">
                                    Esperando Siguiente Turno
                                </h3>
                                <p class="text-muted-color text-xs max-w-md mx-auto">
                                    Por favor permanezca atento a la pantalla y al audio de su sala.
                                </p>
                            </div>
                        </ng-template>
                    </div>
                </div>

                <!-- 3.b: Panel de Turnos en Llamado / En Atención (GET /Turnos/pantalla-publica) -->
                <div class="col-span-12 lg:col-span-5 flex flex-col">
                    <div class="card flex-grow flex flex-col p-5 bg-surface-0 dark:bg-surface-900 rounded-2xl shadow-lg border border-surface-200 dark:border-surface-700">
                        <div class="flex items-center justify-between pb-3 mb-3 border-b border-surface-200 dark:border-surface-700">
                            <div class="flex items-center gap-2">
                                <i class="pi pi-bell text-primary text-lg"></i>
                                <h3 class="text-sm font-bold text-surface-900 dark:text-surface-0 m-0">
                                    Llamando / En Atención ({{ turnosPublicos.length }})
                                </h3>
                            </div>
                            <span class="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                                En vivo
                            </span>
                        </div>

                        <div class="flex-grow space-y-2.5 overflow-y-auto max-h-[320px]">
                            <div
                                *ngFor="let t of turnosPublicos"
                                class="p-3 rounded-xl border border-primary/20 bg-primary/5 dark:bg-primary/10 flex items-center justify-between">
                                <div>
                                    <div class="flex items-center gap-2">
                                        <span class="font-mono font-bold text-lg text-primary">{{ t.scodigo }}</span>
                                        <span class="text-xs font-semibold text-surface-800 dark:text-surface-200 truncate max-w-[170px]">
                                            {{ t.nombreVisitante }}
                                        </span>
                                    </div>
                                    <div class="text-[11px] text-muted-color flex items-center gap-1 mt-0.5">
                                        <i class="pi pi-building text-[10px]"></i>
                                        <span>{{ t.nombreSala }}</span>
                                    </div>
                                </div>
                                <div class="text-right">
                                    <p-tag 
                                        [value]="getEstadoLabel(t.estado)" 
                                        [severity]="t.estado === 'EnAtencion' ? 'success' : 'info'" 
                                        styleClass="text-[10px]" />
                                    <div class="text-[10px] text-muted-color mt-1 font-mono" *ngIf="t.dfechaLlamadoEn">
                                        {{ t.dfechaLlamadoEn | date:'HH:mm:ss' }}
                                    </div>
                                </div>
                            </div>

                            <div *ngIf="turnosPublicos.length === 0" class="text-center py-8 text-muted-color">
                                <i class="pi pi-inbox text-2xl mb-1 text-muted-color block"></i>
                                <p class="text-xs m-0">No hay personas siendo atendidas en este momento.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card p-4 bg-surface-0 dark:bg-surface-900 rounded-2xl shadow-lg border border-surface-200 dark:border-surface-700">
                <div class="flex items-center justify-between pb-2 mb-3 border-b border-surface-200 dark:border-surface-700">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-building text-primary text-xl"></i>
                        <h2 class="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-0 m-0">Atención por Sala</h2>
                    </div>
                    <span class="text-xs text-muted-color">
                        Total en espera: <strong class="text-amber-600 dark:text-amber-400">{{ totalTurnosEnEspera }}</strong>
                    </span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <section
                        *ngFor="let grupo of salasMonitor"
                        class="rounded-xl border border-surface-200 dark:border-surface-700 overflow-hidden">
                        <div class="flex items-center justify-between gap-2 p-2.5 bg-surface-50 dark:bg-surface-800/70 border-b border-surface-200 dark:border-surface-700">
                            <h3 class="flex items-center gap-2 min-w-0 font-bold text-sm text-surface-900 dark:text-surface-0 m-0">
                                <i class="pi pi-building text-primary shrink-0"></i>
                                <span class="truncate" [title]="grupo.nombreSala">{{ grupo.nombreSala }}</span>
                            </h3>
                            <span class="text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 whitespace-nowrap">
                                {{ grupo.turnosEnEspera.length }} en espera
                            </span>
                        </div>

                        <div class="grid grid-cols-1 lg:grid-cols-12">
                            <div class="lg:col-span-5 p-3 border-b lg:border-b-0 lg:border-r border-surface-200 dark:border-surface-700">
                                <div class="text-[11px] uppercase tracking-wide font-bold text-primary mb-2">
                                    <i class="pi pi-volume-up mr-1"></i>Turno llamado
                                </div>
                                <ng-container *ngIf="grupo.turnoActual as actual; else sinTurnoActual">
                                    <div class="flex flex-col items-center text-center p-2.5 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/20">
                                        <span class="font-mono text-3xl font-black text-primary">{{ actual.scodigo }}</span>
                                        <span class="mt-0.5 text-sm font-bold text-surface-900 dark:text-surface-0 line-clamp-1">{{ actual.nombreVisitante || 'Visitante' }}</span>
                                        <div class="flex items-center gap-2 mt-1">
                                            <p-tag
                                                [value]="getEstadoLabel(actual.estado)"
                                                [severity]="actual.estado === 'EnAtencion' ? 'success' : 'info'" />
                                            <span *ngIf="actual.dfechaLlamadoEn" class="text-[11px] font-mono text-muted-color">
                                                {{ actual.dfechaLlamadoEn | date:'HH:mm:ss' }}
                                            </span>
                                        </div>
                                        <p-button
                                            *ngIf="actual.estado === 'Llamado'"
                                            label="Repetir llamado"
                                            icon="pi pi-volume-up"
                                            severity="primary"
                                            [outlined]="true"
                                            size="small"
                                            styleClass="mt-2"
                                            (onClick)="anunciarVoz(actual)" />
                                    </div>
                                </ng-container>
                                <ng-template #sinTurnoActual>
                                    <div class="h-full min-h-20 flex items-center justify-center text-xs text-muted-color italic">
                                        No hay un turno llamado en esta sala.
                                    </div>
                                </ng-template>
                            </div>

                            <div class="lg:col-span-7 p-3">
                                <div class="flex items-center justify-between mb-2 gap-2">
                                    <div class="text-[11px] uppercase tracking-wide font-bold text-amber-600 dark:text-amber-400">
                                        <i class="pi pi-users mr-1"></i>Próximos en espera
                                    </div>
                                    <span class="text-[10px] text-muted-color whitespace-nowrap">Por llegada</span>
                                </div>
                                <div class="space-y-1.5 overflow-y-auto max-h-40">
                                    <div
                                        *ngFor="let t of grupo.turnosEnEspera; let idx = index"
                                        class="p-2 rounded-lg bg-surface-50 dark:bg-surface-800/70 border border-surface-200 dark:border-surface-700 flex items-center justify-between gap-2">
                                        <div class="flex items-center gap-2 min-w-0">
                                            <span class="font-mono font-bold text-muted-color text-xs w-5">#{{ idx + 1 }}</span>
                                            <span class="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded text-xs">
                                                {{ t.scodigo || ('#' + t.idTurno) }}
                                            </span>
                                            <span class="font-semibold text-xs text-surface-800 dark:text-surface-100 truncate">
                                                {{ t.nombreVisitante }}
                                            </span>
                                        </div>
                                        <span *ngIf="t.sprioridad === 'Prioritario'" class="text-[9px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 px-1.5 py-0.5 rounded whitespace-nowrap">
                                            Prioritario
                                        </span>
                                    </div>
                                    <div *ngIf="grupo.turnosEnEspera.length === 0" class="text-center py-4 text-muted-color text-[11px] italic">
                                        No hay personas en espera en esta sala.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>

                    <div *ngIf="salasMonitor.length === 0" class="text-center py-10 text-muted-color">
                        <i class="pi pi-inbox text-3xl mb-2 block"></i>
                        No hay turnos llamados ni personas en espera.
                    </div>
                </div>

                <div class="pt-3 mt-4 border-t border-surface-200 dark:border-surface-700 flex justify-between items-center text-xs text-muted-color">
                    <span class="flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                        Monitor sincronizado
                    </span>
                    <span>Refresco automático cada 5 segundos (Polling)</span>
                </div>
            </div>

            <!-- 3.a: Turnos EN ESPERA Agrupados POR SALA (GET /Turnos/cola-espera) -->
            <div *ngIf="false" class="card p-5 bg-surface-0 dark:bg-surface-900 rounded-2xl shadow-lg border border-surface-200 dark:border-surface-700">
                <div class="flex items-center justify-between pb-3 mb-4 border-b border-surface-200 dark:border-surface-700">
                    <div class="flex items-center gap-2">
                        <i class="pi pi-users text-amber-500 text-xl"></i>
                        <h2 class="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-0 m-0">
                            Turnos en Espera Agrupados por Sala
                        </h2>
                    </div>
                    <span class="text-xs text-muted-color">
                        Total en espera: <strong class="text-amber-600 dark:text-amber-400">{{ totalTurnosEnEspera }}</strong> personas
                    </span>
                </div>

                <!-- Grid de Salas con sus respectivos turnos en espera -->
                <div class="grid grid-cols-12 gap-4">
                    <div 
                        *ngFor="let grupo of salasEnEspera" 
                        class="col-span-12 md:col-span-6 xl:col-span-4 flex flex-col">
                        <div class="p-4 rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/70 h-full flex flex-col justify-between">
                            <!-- 3.a: Encabezado por sala: "Sala X — N en espera" -->
                            <div class="flex items-center justify-between pb-2 mb-3 border-b border-surface-200 dark:border-surface-700">
                                <div class="flex items-center gap-1.5 truncate mr-2">
                                    <i class="pi pi-building text-primary text-xs"></i>
                                    <h3 class="font-bold text-xs sm:text-sm text-surface-900 dark:text-surface-0 truncate m-0" [title]="grupo.nombreSala">
                                        {{ grupo.nombreSala }}
                                    </h3>
                                </div>
                                <span class="text-xs px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 whitespace-nowrap">
                                    {{ grupo.nombreSala }} — {{ grupo.totalEnEspera }} en espera
                                </span>
                            </div>

                            <!-- Lista de turnos en espera con Código y nombreVisitante -->
                            <div class="space-y-2 flex-grow overflow-y-auto max-h-[220px]">
                                <div 
                                    *ngFor="let t of grupo.turnos; let idx = index" 
                                    class="p-2.5 rounded-lg bg-surface-0 dark:bg-surface-900 border border-surface-200 dark:border-surface-700/80 flex items-center justify-between text-xs">
                                    <div class="flex items-center gap-2">
                                        <span class="font-mono font-bold text-muted-color text-[11px] w-4">#{{ idx + 1 }}</span>
                                        <span class="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded text-xs">
                                            {{ t.scodigo || ('#' + t.idTurno) }}
                                        </span>
                                        <!-- 3.a: nombreVisitante visible -->
                                        <div class="font-semibold text-surface-800 dark:text-surface-100 truncate max-w-[140px] sm:max-w-[180px]">
                                            {{ t.nombreVisitante }}
                                        </div>
                                    </div>
                                    <span *ngIf="t.sprioridad === 'Prioritario'" class="text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 px-1.5 py-0.5 rounded">
                                        Prioritario
                                    </span>
                                </div>

                                <div *ngIf="grupo.turnos.length === 0" class="text-center py-6 text-muted-color text-xs italic">
                                    Sin personas en espera en esta sala.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="pt-3 mt-4 border-t border-surface-200 dark:border-surface-700 flex justify-between items-center text-xs text-muted-color">
                    <span class="flex items-center gap-1.5">
                        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
                        Monitor sincronizado
                    </span>
                    <span>Refresco automático cada 5 segundos (Polling)</span>
                </div>
            </div>
        </div>
    `
})
export class SgvtiPantallaTurnosComponent implements OnInit, OnDestroy {
    horaActual: string = '';
    fechaActual: string = '';
    
    // Turnos de pantalla pública (Llamado / EnAtencion)
    turnosPublicos: PgTurnoPublicoDto[] = [];
    turnoDestacado: PgTurnoPublicoDto = {};
    
    // Turnos en cola de espera (GET /Turnos/cola-espera)
    colaEsperaTurnos: PgTurnoResponseDto[] = [];

    private ultimoCodigoAnunciadoPorSala: Record<string, string> = {};
    private timerInterval: any;
    private pollInterval: any;

    constructor(private sgvtiService: SgvtiService) {}

    ngOnInit(): void {
        this.actualizarReloj();
        this.timerInterval = setInterval(() => this.actualizarReloj(), 1000);

        this.cargarDatosMonitor();
        // 3.b: Refresco: polling cada 5s a /cola-espera y /pantalla-publica
        // TODO: Reemplazar polling periódico por WebSocket (SignalR / Native WebSocket) cuando el backend lo implemente.
        this.pollInterval = setInterval(() => this.cargarDatosMonitor(), 5000);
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

    /**
     * Consumo de endpoints clave:
     * - GET /Turnos/pantalla-publica?limite=20 (para sección llamada/en atención)
     * - GET /Turnos/cola-espera (para sección en espera agrupada por sala)
     */
    private cargarDatosMonitor(): void {
        // Cargar turnos llamados / en atención
        this.sgvtiService.cargarPantallaPublica(20).subscribe({
            next: (turnos) => {
                this.turnosPublicos = turnos || [];
                this.turnoDestacado = this.turnosPublicos[0] || {};

                const salasConLlamado = new Set<string>();
                for (const grupo of this.salasMonitor) {
                    const turno = grupo.turnoActual;
                    if (turno?.estado !== 'Llamado' || !turno.scodigo) continue;

                    const claveSala = this.normalizarNombreSala(grupo.nombreSala);
                    salasConLlamado.add(claveSala);
                    if (this.ultimoCodigoAnunciadoPorSala[claveSala] !== turno.scodigo) {
                        this.anunciarVoz(turno, false);
                        this.ultimoCodigoAnunciadoPorSala[claveSala] = turno.scodigo;
                    }
                }

                for (const sala of Object.keys(this.ultimoCodigoAnunciadoPorSala)) {
                    if (!salasConLlamado.has(sala)) delete this.ultimoCodigoAnunciadoPorSala[sala];
                }
            }
        });

        // Cargar turnos en cola de espera (agrupados por sala)
        this.sgvtiService.cargarColaEspera().subscribe({
            next: (cola) => {
                this.colaEsperaTurnos = cola || [];
            }
        });
    }

    /**
     * 3.a: Turnos EN ESPERA agrupados POR SALA
     * Encabezado por sala: "Sala X — N en espera"
     */
    get salasEnEspera(): SalaEsperaGrupo[] {
        const mapa = new Map<string, SalaEsperaGrupo>();

        for (const t of this.colaEsperaTurnos) {
            const nombre = t.nombreSala || (t.salaId ? `Sala #${t.salaId}` : 'Sala General');
            if (!mapa.has(nombre)) {
                mapa.set(nombre, {
                    nombreSala: nombre,
                    salaId: t.salaId,
                    totalEnEspera: 0,
                    turnos: []
                });
            }
            const grupo = mapa.get(nombre)!;
            grupo.turnos.push(t);
            grupo.totalEnEspera++;
        }

        const grupos = Array.from(mapa.values());

        for (const grupo of grupos) {
            grupo.turnos.sort((a, b) => this.compararPorLlegada(a, b));
        }
        return grupos.sort((a, b) => b.totalEnEspera - a.totalEnEspera);
    }

    get salasMonitor(): SalaMonitorGrupo[] {
        const grupos = new Map<string, SalaMonitorGrupo>();
        const obtenerGrupo = (nombreSala: string): SalaMonitorGrupo => {
            const key = this.normalizarNombreSala(nombreSala);
            let grupo = grupos.get(key);
            if (!grupo) {
                grupo = { nombreSala, turnoActual: null, turnosEnEspera: [] };
                grupos.set(key, grupo);
            }
            return grupo;
        };

        for (const turno of this.turnosPublicos) {
            if (turno.estado !== 'Llamado' && turno.estado !== 'EnAtencion') continue;
            const sala = turno.nombreSala || 'Sala General';
            const grupo = obtenerGrupo(sala);
            if (!grupo.turnoActual || this.esTurnoActualMasReciente(turno, grupo.turnoActual)) {
                grupo.turnoActual = turno;
            }
        }

        for (const turno of this.colaEsperaTurnos) {
            const sala = turno.nombreSala || (turno.salaId ? `Sala #${turno.salaId}` : 'Sala General');
            obtenerGrupo(sala).turnosEnEspera.push(turno);
        }

        return Array.from(grupos.values())
            .map(grupo => ({
                ...grupo,
                turnosEnEspera: [...grupo.turnosEnEspera].sort((a, b) => this.compararPorLlegada(a, b))
            }))
            .sort((a, b) => a.nombreSala.localeCompare(b.nombreSala, 'es'));
    }

    private normalizarNombreSala(nombreSala: string): string {
        return nombreSala.trim().toLocaleLowerCase('es');
    }

    private esTurnoActualMasReciente(
        candidato: PgTurnoPublicoDto,
        actual: PgTurnoPublicoDto
    ): boolean {
        const prioridadEstado = (estado?: string | null): number => estado === 'Llamado' ? 2 : 1;
        if (prioridadEstado(candidato.estado) !== prioridadEstado(actual.estado)) {
            return prioridadEstado(candidato.estado) > prioridadEstado(actual.estado);
        }

        const fechaCandidata = candidato.dfechaLlamadoEn
            ? new Date(candidato.dfechaLlamadoEn).getTime()
            : Number.NaN;
        const fechaActual = actual.dfechaLlamadoEn
            ? new Date(actual.dfechaLlamadoEn).getTime()
            : Number.NaN;
        return Number.isFinite(fechaCandidata) && Number.isFinite(fechaActual) && fechaCandidata > fechaActual;
    }

    private compararPorLlegada(a: PgTurnoResponseDto, b: PgTurnoResponseDto): number {
        const fechaA = a.dfechaCreadoEn || a.dfechaCreacion;
        const fechaB = b.dfechaCreadoEn || b.dfechaCreacion;
        const tiempoA = fechaA ? new Date(fechaA).getTime() : Number.NaN;
        const tiempoB = fechaB ? new Date(fechaB).getTime() : Number.NaN;
        if (Number.isFinite(tiempoA) && Number.isFinite(tiempoB) && tiempoA !== tiempoB) {
            return tiempoA - tiempoB;
        }
        return (a.nnumero || a.idTurno || 0) - (b.nnumero || b.idTurno || 0);
    }

    get totalTurnosEnEspera(): number {
        return this.colaEsperaTurnos.length;
    }

    getEstadoLabel(estado?: string | null): string {
        const estadoNormalizado = (estado || 'Llamado').replace(/[\s_-]/g, '').toLowerCase();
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
                return estado || 'Llamado';
        }
    }

    anunciarVoz(turno: PgTurnoPublicoDto, reemplazarAnuncioActual: boolean = true): void {
        if ('speechSynthesis' in window && turno.scodigo) {
            const sala = turno.nombreSala || 'su sala de atención';
            const nombre = turno.nombreVisitante ? `${turno.nombreVisitante}.` : '';
            const mensaje = `Turno ${turno.scodigo}. ${nombre} Por favor dirigirse a ${sala}.`;

            const utterance = new SpeechSynthesisUtterance(mensaje);
            utterance.lang = 'es-ES';
            utterance.rate = 0.92;
            if (reemplazarAnuncioActual) window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utterance);
        }
    }
}
