import { Component, HostListener, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TurnosService } from '@/core/services/turnos.service';
import { PgTurnoResponseDto, PgTurnoPublicoDto } from '@/core/models/turno.model';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';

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
    imports: [CommonModule, ButtonModule, TagModule, PageHeaderComponent],
    templateUrl: './pantalla-turnos.component.html',
    styleUrl: './pantalla-turnos.component.css'
})
export class SgvtiPantallaTurnosComponent implements OnInit, OnDestroy {
    horaActual: string = '';
    fechaActual: string = '';
    readonly pantallaCompleta = signal(false);
    
    // Turnos de pantalla pública (Llamado / EnAtencion)
    turnosPublicos: PgTurnoPublicoDto[] = [];
    turnoDestacado: PgTurnoPublicoDto = {};
    
    // Turnos en cola de espera (GET /Turnos/cola-espera)
    colaEsperaTurnos: PgTurnoResponseDto[] = [];
    turnosDelDia: PgTurnoResponseDto[] = [];

    private ultimoCodigoAnunciadoPorSala: Record<string, string> = {};
    private timerInterval: any;
    private pollInterval: any;

    constructor(private turnosService: TurnosService) {}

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
        document.body.classList.remove('monitor-sala-activo');
    }

    @HostListener('document:fullscreenchange')
    onFullscreenChange(): void {
        this.pantallaCompleta.set(!!document.fullscreenElement);
        document.body.classList.toggle('monitor-sala-activo', !!document.fullscreenElement);
    }

    async alternarPantallaCompleta(): Promise<void> {
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await document.documentElement.requestFullscreen();
            }
        } catch (error) {
            console.error('No fue posible cambiar a pantalla completa:', error);
        }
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
        this.turnosService.obtenerPantallaPublica(20).subscribe({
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
        this.turnosService.listarColaEspera().subscribe({
            next: (cola) => {
                this.colaEsperaTurnos = cola || [];
            }
        });

        // Busca el detalle completo del turno como respaldo: el llamado conserva
        // el documento del visitante aunque el endpoint publico no lo haya enviado.
        this.turnosService.listar().subscribe({
            next: (turnos) => {
                this.turnosDelDia = turnos || [];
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
            const turnoCompleto = this.enriquecerTurnoPublico(turno);
            const sala = turnoCompleto.nombreSala || 'Sala General';
            const grupo = obtenerGrupo(sala);
            if (!grupo.turnoActual || this.esTurnoActualMasReciente(turnoCompleto, grupo.turnoActual)) {
                grupo.turnoActual = turnoCompleto;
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

    private enriquecerTurnoPublico(turno: PgTurnoPublicoDto): PgTurnoPublicoDto {
        if (turno.documentoVisitante && turno.nombreVisitante) return turno;

        const detalle = this.turnosDelDia.find(t =>
            t.scodigo === turno.scodigo
        );

        if (!detalle) return turno;

        return {
            ...turno,
            documentoVisitante: turno.documentoVisitante || detalle.documentoVisitante,
            nombreVisitante: turno.nombreVisitante || detalle.nombreVisitante
        };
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
