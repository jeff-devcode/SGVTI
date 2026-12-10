import { Component, HostListener, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TagModule } from 'primeng/tag';
import { Subscription } from 'rxjs';
import { TurnosService } from '@/core/services/turnos.service';
import { RealtimeService } from '@/core/realtime/realtime.service';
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
    imports: [CommonModule, ButtonModule, DialogModule, TagModule, PageHeaderComponent],
    templateUrl: './pantalla-turnos.component.html',
    styleUrl: './pantalla-turnos.component.css'
})
export class SgvtiPantallaTurnosComponent implements OnInit, OnDestroy {
    horaActual: string = '';
    fechaActual: string = '';
    readonly pantallaCompleta = signal(false);
    private readonly esEscritorio = typeof window !== 'undefined' && !!window.sgvtiDesktop?.esEscritorio;
    private pantallaCompletaSub?: () => void;
    
    // Turnos de pantalla pública (solo Llamado)
    turnosPublicos: PgTurnoPublicoDto[] = [];
    turnoDestacado: PgTurnoPublicoDto = {};
    
    // Turnos en cola de espera (GET /Turnos/cola-espera)
    colaEsperaTurnos: PgTurnoResponseDto[] = [];
    turnosDelDia: PgTurnoResponseDto[] = [];

    // Modal de alerta sonora: se muestra por cada llamado detectado en el monitor.
    modalAlertaVisible = false;
    turnoAlertaActual: PgTurnoPublicoDto | null = null;
    private timerAlerta?: ReturnType<typeof setTimeout>;
    private turnosAlertaPendientes: PgTurnoPublicoDto[] = [];

    private ultimoCodigoAnunciadoPorSala: Record<string, string> = {};
    private timerInterval: any;
    private pollInterval: any;
    private realtimeSubs: Subscription[] = [];
    private recargaPendiente?: ReturnType<typeof setTimeout>;
    private detalleSolicitado = new Set<number>();

    constructor(
        private turnosService: TurnosService,
        public realtime: RealtimeService
    ) {}

    ngOnInit(): void {
        this.actualizarReloj();
        this.timerInterval = setInterval(() => this.actualizarReloj(), 1000);

        this.cargarDatosMonitor();
        void this.realtime.conectar();

        this.realtimeSubs.push(
            this.realtime.pantallaActualizada$.subscribe(turno =>
                this.aplicarTurnoPantalla(turno)),
            this.realtime.turnoActualizado$.subscribe(turno =>
                this.aplicarTurnoActualizado(turno)),
            this.realtime.reconectado$.subscribe(() =>
                this.programarRecarga(true))
        );

        if (this.esEscritorio) {
            void this.sincronizarPantallaCompleta();

            const suscribir = window.sgvtiDesktop?.alCambiarPantallaCompleta;
            if (suscribir) {
                this.pantallaCompletaSub = suscribir(estado =>
                    this.aplicarEstadoPantallaCompleta(estado.pantallaCompleta));
            }
        }

        // Red de seguridad: si el socket no está disponible, refresca cada 15 s.
        this.pollInterval = setInterval(() => {
            if (!this.realtime.conectado) {
                this.cargarDatosMonitor();
            }
        }, 15000);
    }

    ngOnDestroy(): void {
        if (this.timerInterval) clearInterval(this.timerInterval);
        if (this.pollInterval) clearInterval(this.pollInterval);
        if (this.recargaPendiente) clearTimeout(this.recargaPendiente);
        if (this.timerAlerta) clearTimeout(this.timerAlerta);
        this.realtimeSubs.forEach(s => s.unsubscribe());
        this.pantallaCompletaSub?.();
        document.body.classList.remove('monitor-sala-activo');
    }

    @HostListener('document:fullscreenchange')
    onFullscreenChange(): void {
        // En Electron el estado se controla desde el proceso principal para
        // poder salir también del modo kiosco.
        if (this.esEscritorio) return;

        this.aplicarEstadoPantallaCompleta(!!document.fullscreenElement);
    }

    async alternarPantallaCompleta(): Promise<void> {
        try {
            const puente = window.sgvtiDesktop;

            if (this.esEscritorio && puente?.alternarPantallaCompleta) {
                const estado = await puente.alternarPantallaCompleta();
                this.aplicarEstadoPantallaCompleta(estado.pantallaCompleta);
                return;
            }

            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else {
                await document.documentElement.requestFullscreen();
            }
        } catch (error) {
            console.error('No fue posible cambiar a pantalla completa:', error);
        }
    }

    private async sincronizarPantallaCompleta(): Promise<void> {
        try {
            const estado = await window.sgvtiDesktop?.estadoPantallaCompleta();
            if (estado) {
                this.aplicarEstadoPantallaCompleta(estado.pantallaCompleta);
            }
        } catch (error) {
            console.error('No fue posible consultar el estado de pantalla completa:', error);
        }
    }

    private aplicarEstadoPantallaCompleta(completa: boolean): void {
        this.pantallaCompleta.set(completa);
        document.body.classList.toggle('monitor-sala-activo', completa);
    }

    private actualizarReloj(): void {
        const ahora = new Date();
        this.horaActual = ahora.toLocaleTimeString('es-VE', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
            timeZone: 'America/Caracas'
        });
        this.fechaActual = ahora.toLocaleDateString('es-VE', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            timeZone: 'America/Caracas'
        });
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
                this.turnosPublicos = (turnos || []).map(turno => this.enriquecerTurnoPublico(turno));
                this.turnoDestacado = this.turnosPublicos[0] || {};
                for (const turno of this.turnosPublicos) {
                    if (turno.idTurno) this.solicitarDetalleSiFalta(turno.idTurno);
                }
                this.procesarAnuncios();
            }
        });

        // Cargar turnos en cola de espera (agrupados por sala)
        this.turnosService.listarColaEspera().subscribe({
            next: (cola) => {
                this.colaEsperaTurnos = cola || [];
            }
        });

        // El detalle también aporta el alias del agente si aún no llegó en el
        // payload público del llamado.
        this.turnosService.listar().subscribe({
            next: (turnos) => {
                this.turnosDelDia = turnos || [];
                this.turnosPublicos = this.turnosPublicos.map(turno => this.enriquecerTurnoPublico(turno));
                this.turnoDestacado = this.turnosPublicos[0] || {};
                if (this.turnoAlertaActual) {
                    this.turnoAlertaActual = this.enriquecerTurnoPublico(this.turnoAlertaActual);
                }
                this.turnosAlertaPendientes = this.turnosAlertaPendientes.map(
                    turno => this.enriquecerTurnoPublico(turno)
                );
            }
        });
    }

    /**
     * Aplica un evento `pantalla:actualizada` sin volver a consultar toda la API.
     * - Llamado -> lista pública
     * - EnEspera -> cola de espera
     * - EnAtencion / Atendido / NoPresentado / Cancelado -> se elimina de ambas listas
     */
    private aplicarTurnoPantalla(turno: PgTurnoPublicoDto): void {
        const id = turno?.idTurno;
        if (!id) {
            this.programarRecarga(true);
            return;
        }

        const estado = this.normalizarEstado(turno.estado);

        // Mantiene el detalle completo (documento del visitante) sincronizado.
        this.mergeDetalle(turno);

        // 1) Lista pública: solo turnos en Llamado.
        const enPantalla = estado === 'llamado';
        // Si el turno pasa a Llamado sin alias (p. ej. se pidió el detalle
        // cuando estaba EnEspera), se libera para reconsultarlo con el agente.
        if (enPantalla && !turno.saliasFuncionario) {
            this.detalleSolicitado.delete(id);
        }
        const indicePantalla = this.turnosPublicos.findIndex(t => t.idTurno === id);

        if (enPantalla) {
            if (indicePantalla >= 0) {
                this.turnosPublicos[indicePantalla] = {
                    ...this.turnosPublicos[indicePantalla],
                    ...turno
                };
            } else {
                this.turnosPublicos = [turno, ...this.turnosPublicos];
            }

            this.turnosPublicos = [...this.turnosPublicos].sort(
                (a, b) => this.tiempo(b.dfechaLlamadoEn) - this.tiempo(a.dfechaLlamadoEn)
            );
            this.turnoDestacado = this.turnosPublicos[0] || {};
        } else if (indicePantalla >= 0) {
            this.turnosPublicos = this.turnosPublicos.filter(t => t.idTurno !== id);
            this.turnoDestacado = this.turnosPublicos[0] || {};
        }

        // 2) Cola de espera: solo los turnos en EnEspera se listan como pendientes.
        // Cuando un turno pasa a Llamado deja de estar en espera (se atiende).
        const enCola = estado === 'enespera';
        const indiceCola = this.colaEsperaTurnos.findIndex(t => t.idTurno === id);

        if (enCola) {
            if (indiceCola >= 0) {
                this.colaEsperaTurnos[indiceCola] = {
                    ...this.colaEsperaTurnos[indiceCola],
                    ...(turno as PgTurnoResponseDto)
                };
            } else {
                this.colaEsperaTurnos.push(turno as PgTurnoResponseDto);
            }
        } else if (indiceCola >= 0) {
            this.colaEsperaTurnos = this.colaEsperaTurnos.filter(t => t.idTurno !== id);
        }

        // 3) Si faltan el documento o el alias, se pide el detalle una sola vez.
        if (enPantalla || enCola) {
            this.solicitarDetalleSiFalta(id);
        }

        this.procesarAnuncios();
    }

    /**
     * Red de seguridad: el evento `turno:actualizado` trae el DTO completo
     * (incluido el alias del agente). Se fusiona para garantizar que el
     * monitor muestre el agente correcto aunque el evento público no lo traiga.
     */
    private aplicarTurnoActualizado(turno: PgTurnoResponseDto): void {
        const id = turno?.idTurno;
        if (!id) return;

        this.mergeDetalle(turno);

        const indicePantalla = this.turnosPublicos.findIndex(t => t.idTurno === id);
        if (indicePantalla >= 0) {
            this.turnosPublicos[indicePantalla] = {
                ...this.turnosPublicos[indicePantalla],
                ...turno
            };
            this.turnoDestacado = this.turnosPublicos[0] || {};
        }

        const indiceCola = this.colaEsperaTurnos.findIndex(t => t.idTurno === id);
        if (indiceCola >= 0) {
            this.colaEsperaTurnos[indiceCola] = {
                ...this.colaEsperaTurnos[indiceCola],
                ...turno
            };
        }

        if (this.turnoAlertaActual?.idTurno === id) {
            this.turnoAlertaActual = { ...this.turnoAlertaActual, ...turno };
        }

        this.turnosAlertaPendientes = this.turnosAlertaPendientes.map(t =>
            t.idTurno === id ? { ...t, ...turno } : t
        );
    }

    private mergeDetalle(turno: PgTurnoPublicoDto | PgTurnoResponseDto): void {
        const id = turno.idTurno;
        if (!id) return;

        const indice = this.turnosDelDia.findIndex(t => t.idTurno === id);
        if (indice >= 0) {
            this.turnosDelDia[indice] = { ...this.turnosDelDia[indice], ...turno };
        } else {
            this.turnosDelDia = [turno as PgTurnoResponseDto, ...this.turnosDelDia];
        }
    }

    /**
     * Consulta el detalle si la pantalla pública no trae el documento o el alias
     * del funcionario que llamó el turno.
     */
    private solicitarDetalleSiFalta(id: number): void {
        const detalle = this.turnosDelDia.find(t => t.idTurno === id);
        const turnoPublico = this.turnosPublicos.find(t => t.idTurno === id);
        if (
            (turnoPublico?.documentoVisitante && turnoPublico?.saliasFuncionario) ||
            (detalle?.documentoVisitante && detalle?.saliasFuncionario) ||
            this.detalleSolicitado.has(id)
        ) return;

        this.detalleSolicitado.add(id);

        this.turnosService.obtenerPorId(id).subscribe({
            next: (completo) => {
                this.mergeDetalle(completo);

                const indiceCola = this.colaEsperaTurnos.findIndex(t => t.idTurno === id);
                if (indiceCola >= 0) {
                    this.colaEsperaTurnos[indiceCola] = { ...this.colaEsperaTurnos[indiceCola], ...completo };
                }

                const indicePantalla = this.turnosPublicos.findIndex(t => t.idTurno === id);
                if (indicePantalla >= 0) {
                    this.turnosPublicos[indicePantalla] = { ...this.turnosPublicos[indicePantalla], ...completo };
                    this.turnoDestacado = this.turnosPublicos[0] || {};
                }
                if (this.turnoAlertaActual?.idTurno === id) {
                    this.turnoAlertaActual = { ...this.turnoAlertaActual, ...completo };
                }
                this.turnosAlertaPendientes = this.turnosAlertaPendientes.map(turno =>
                    turno.idTurno === id ? { ...turno, ...completo } : turno
                );
            },
            error: () => this.detalleSolicitado.delete(id)
        });
    }

    /**
     * Muestra el modal de alerta sonora por 5 segundos. Si llegó un nuevo llamado
     * mientras el modal estaba visible, se agenda como turno pendiente para
     * desplegarlo inmediatamente cuando el modal actual se cierre.
     */
    private mostrarModalAlerta(turno: PgTurnoPublicoDto): void {
        this.reproducirAlerta();
        this.turnoAlertaActual = this.resolverTurnoConDetalle(turno);
        this.modalAlertaVisible = true;

        if (this.timerAlerta) clearTimeout(this.timerAlerta);
        this.timerAlerta = setTimeout(() => {
            this.timerAlerta = undefined;
            this.modalAlertaVisible = false;
            this.mostrarSiguienteAlertaPendiente();
        }, 5000);
    }

    private mostrarSiguienteAlertaPendiente(): void {
        while (this.turnosAlertaPendientes.length > 0) {
            const siguiente = this.turnosAlertaPendientes.shift()!;
            // Si el turno dejó de estar llamado mientras esperaba, no se anuncia.
            if (this.normalizarEstado(siguiente.estado) !== 'llamado') continue;
            this.mostrarModalAlerta(siguiente);
            return;
        }
    }

    private procesarAnuncios(): void {
        const salasConLlamado = new Set<string>();

        for (const grupo of this.salasMonitor) {
            const turno = grupo.turnoActual;

            if (this.normalizarEstado(turno?.estado) !== 'llamado' ||
                (!turno?.documentoVisitante && !turno?.scodigo)) {
                continue;
            }

            const claveSala = this.normalizarNombreSala(grupo.nombreSala);
            salasConLlamado.add(claveSala);

            const claveTurno = `${turno.scodigo || turno.documentoVisitante}|${turno.dfechaLlamadoEn || ''}`;

            if (this.ultimoCodigoAnunciadoPorSala[claveSala] !== claveTurno) {
                this.ultimoCodigoAnunciadoPorSala[claveSala] = claveTurno;

                if (this.modalAlertaVisible) {
                    // Ya hay una alerta en curso: la siguiente solicitud se encola para
                    // sonar y mostrarse cuando cierre la alerta actual.
                    if (!this.turnosAlertaPendientes.some(t => t.idTurno === turno.idTurno)) {
                        this.turnosAlertaPendientes.push(turno);
                    }
                } else {
                    this.mostrarModalAlerta(turno);
                }
            }
        }

        for (const sala of Object.keys(this.ultimoCodigoAnunciadoPorSala)) {
            if (!salasConLlamado.has(sala)) {
                delete this.ultimoCodigoAnunciadoPorSala[sala];
            }
        }
    }

    private programarRecarga(inmediata = false): void {
        if (this.recargaPendiente) clearTimeout(this.recargaPendiente);

        this.recargaPendiente = setTimeout(() => {
            this.recargaPendiente = undefined;
            this.cargarDatosMonitor();
        }, inmediata ? 0 : 300);
    }

    /**
     * Enriquece el turno del modal de alerta con el detalle completo cuando existe,
     * para conservar el alias (usuario) del agente que realizó el llamado.
     */
    private resolverTurnoConDetalle(turno: PgTurnoPublicoDto): PgTurnoPublicoDto {
        const detalle = turno.idTurno
            ? this.turnosDelDia.find(t => t.idTurno === turno.idTurno)
            : (turno.scodigo
                ? this.turnosDelDia.find(t => t.scodigo === turno.scodigo)
                : undefined);

        if (!detalle) return turno;

        return { ...turno, ...detalle };
    }

    private normalizarEstado(estado?: string | null): string {
        return (estado || '').replace(/[\s_-]/g, '').toLowerCase();
    }

    private tiempo(valor?: string): number {
        return valor ? new Date(valor).getTime() : 0;
    }

    /**
     * 3.a: Turnos EN ESPERA agrupados POR SALA
     * Encabezado por sala: "Sala X — N en espera"
     */
    get salasEnEspera(): SalaEsperaGrupo[] {
        const mapa = new Map<string, SalaEsperaGrupo>();

        for (const t of this.colaEsperaTurnos) {
            // Solo los turnos en EnEspera se listan como pendientes.
            // Un turno en Llamado/EnAtencion ya no debe aparecer como pendiente.
            if (this.normalizarEstado(t.estado) !== 'enespera') continue;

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
            const estado = this.normalizarEstado(turno.estado);
            if (estado !== 'llamado') continue;
            const turnoCompleto = this.enriquecerTurnoPublico(turno);
            const sala = turnoCompleto.nombreSala || 'Sala General';
            const grupo = obtenerGrupo(sala);
            if (!grupo.turnoActual || this.esTurnoActualMasReciente(turnoCompleto, grupo.turnoActual)) {
                grupo.turnoActual = turnoCompleto;
            }
        }

        for (const turno of this.colaEsperaTurnos) {
            // Un turno en Llamado/EnAtencion ya no debe mostrarse como pendiente.
            if (this.normalizarEstado(turno.estado) !== 'enespera') continue;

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
        if (turno.documentoVisitante && turno.nombreVisitante && turno.saliasFuncionario) return turno;

        const detalle = turno.idTurno
            ? this.turnosDelDia.find(t => t.idTurno === turno.idTurno)
            : this.turnosDelDia.find(t => t.scodigo === turno.scodigo);

        if (!detalle) return turno;

        return {
            ...turno,
            documentoVisitante: turno.documentoVisitante || detalle.documentoVisitante,
            nombreVisitante: turno.nombreVisitante || detalle.nombreVisitante,
            saliasFuncionario: turno.saliasFuncionario || detalle.saliasFuncionario
        };
    }

    private normalizarNombreSala(nombreSala: string): string {
        return nombreSala.trim().toLocaleLowerCase('es');
    }

    private esTurnoActualMasReciente(
        candidato: PgTurnoPublicoDto,
        actual: PgTurnoPublicoDto
    ): boolean {
        const prioridadEstado = (estado?: string | null): number =>
            this.normalizarEstado(estado) === 'llamado' ? 2 : 1;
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

    esPrioritario(turno?: { sprioridad?: string | null } | null): boolean {
        return (turno?.sprioridad || '').trim().toLowerCase() === 'prioritario';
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

    /**
     * Reproduce el sonido de alerta (timbre tipo "tilin") para cada llamado detectado en el monitor.
     */
    reproducirAlerta(): void {
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const contexto = new AudioContextClass();
            const oscilador = contexto.createOscillator();
            const gain = contexto.createGain();

            oscilador.connect(gain);
            gain.connect(contexto.destination);
            oscilador.type = 'sine';

            // Nuevo timbre de alerta: campana con decaimiento.
            const frecuencia = 1046;
            const duracion = 2;
            const tiempoActual = contexto.currentTime;

            gain.gain.setValueAtTime(0.25, tiempoActual);
            gain.gain.exponentialRampToValueAtTime(0.001, tiempoActual + duracion);
            oscilador.frequency.setValueAtTime(frecuencia, tiempoActual);
            oscilador.start(tiempoActual);
            oscilador.stop(tiempoActual + duracion);
            oscilador.onended = () => void contexto.close();
        } catch (error) {
            console.warn('No se pudo reproducir el sonido de alerta:', error);
        }
    }
}
