import { Component, OnDestroy, OnInit } from '@angular/core';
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
import { Subscription } from 'rxjs';
import { TurnosService } from '@/core/services/turnos.service';
import { SalasService } from '@/core/services/salas.service';
import { RealtimeService } from '@/core/realtime/realtime.service';
import { PgTurnoResponseDto, PgTurnoCambioEstadoDto } from '@/core/models/turno.model';
import { SgvtiTicketDialogComponent } from '@/shared/components/ticket-dialog/ticket-dialog.component';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';
import { AuthService } from '@/core/auth/auth.service';
import { PermissionService } from '@/core/auth/permission.service';
import { getApiErrorMessage } from '@/core/http/error.util';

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
        SgvtiTicketDialogComponent,
        PageHeaderComponent
    ],
    templateUrl: './control-solicitudes.component.html',
    styleUrl: './control-solicitudes.component.css'
})
export class SgvtiControlSolicitudesComponent implements OnInit, OnDestroy {
    filtroEstado: string = 'TODOS';
    filtroSalaSeleccionada: string = 'TODAS';
    modalComprobanteVisible: boolean = false;
    turnoSeleccionado: PgTurnoResponseDto | null = null;

    private realtimeSubs: Subscription[] = [];
    private recargaPendiente?: ReturnType<typeof setTimeout>;

    // 2.c: Registro de contador de llamadas por idTurno (máximo 3) persistido localmente
    contadorLlamadas: Record<number, number> = {};

    opcionesSalas: { label: string; value: string }[] = [
        { label: 'Todas las Salas', value: 'TODAS' }
    ];

    constructor(
        public turnosService: TurnosService,
        public salasService: SalasService,
        public authService: AuthService,
        public permissionService: PermissionService,
        private messageService: MessageService,
        private confirmationService: ConfirmationService,
        public realtime: RealtimeService
    ) {}

    get tituloPagina(): string {
        return this.authService.isFuncionario()
            ? `Control de Sala - ${this.authService.assignedSalaNombre() || 'Mi Sala'}`
            : 'Control y Monitoreo de Solicitudes';
    }

    get subtituloPagina(): string {
        if (this.authService.isFuncionario()) {
            const sala = this.authService.assignedSalaNombre() || `Sala #${this.authService.assignedSalaId()}`;
            return `Sala asignada: ${sala}. Llama al siguiente turno, inicia la atención o marca si no asistió.`;
        }
        return 'Gestión del flujo de atención: orden de llegada (FIFO), regla de 3 llamados, atención y finalización de turnos.';
    }

    ngOnInit(): void {
        this.cargarContadoresAlmacenados();
        this.cargarSalasDisponibles();
        this.cargarDatos();

        void this.realtime.conectar();

        this.realtimeSubs.push(
            this.realtime.turnoCreado$.subscribe(() => this.programarRecarga()),
            this.realtime.turnoActualizado$.subscribe(() => this.programarRecarga()),
            this.realtime.reconectado$.subscribe(() => this.programarRecarga())
        );
    }

    ngOnDestroy(): void {
        if (this.recargaPendiente) clearTimeout(this.recargaPendiente);
        this.realtimeSubs.forEach(s => s.unsubscribe());
    }

    /**
     * Refresco con debounce: varios eventos seguidos producen una sola consulta.
     * Se vuelve a consultar para respetar los filtros de rol/sala/estado.
     */
    private programarRecarga(): void {
        if (this.recargaPendiente) clearTimeout(this.recargaPendiente);

        this.recargaPendiente = setTimeout(() => {
            this.recargaPendiente = undefined;
            this.cargarDatos();
        }, 250);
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
        this.salasService.listar(true).subscribe(salas => {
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
                this.turnosService.listar(undefined, salaId).subscribe();
            }
        } else if (this.filtroSalaSeleccionada && this.filtroSalaSeleccionada !== 'TODAS') {
            this.turnosService.listar(undefined, this.filtroSalaSeleccionada).subscribe();
        } else {
            this.turnosService.listar().subscribe();
        }
    }

    onCambioFiltroSala(): void {
        this.cargarDatos();
    }

    /**
     * Turnos filtrados según la sala
     */
    get turnosFiltradosPorSala(): PgTurnoResponseDto[] {
        const todos = this.turnosService.turnos();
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
        const filtrados = this.filtroEstado === 'TODOS'
            ? base
            : base.filter(t => t.estado === this.filtroEstado);

        if (!this.authService.isFuncionario()) return filtrados;

        return [...filtrados].sort((a, b) => {
            const prioridadEstado = this.prioridadEstadoParaFuncionario(a.estado) -
                this.prioridadEstadoParaFuncionario(b.estado);
            if (prioridadEstado !== 0) return prioridadEstado;

            const fechaA = a.dfechaCreadoEn || a.dfechaCreacion;
            const fechaB = b.dfechaCreadoEn || b.dfechaCreacion;
            const tiempoA = fechaA ? new Date(fechaA).getTime() : Number.NaN;
            const tiempoB = fechaB ? new Date(fechaB).getTime() : Number.NaN;
            if (Number.isFinite(tiempoA) && Number.isFinite(tiempoB) && tiempoA !== tiempoB) {
                return tiempoA - tiempoB;
            }
            return (a.nnumero || a.idTurno || 0) - (b.nnumero || b.idTurno || 0);
        });
    }

    private prioridadEstadoParaFuncionario(estado?: string | null): number {
        switch ((estado || '').replace(/[\s_-]/g, '').toLowerCase()) {
            case 'enatencion':
                return 0;
            case 'enespera':
                return 1;
            case 'llamado':
                return 2;
            case 'atendido':
                return 3;
            case 'nopresentado':
                return 4;
            case 'cancelado':
                return 5;
            default:
                return 6;
        }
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
            return this.authService.isFuncionario() ? 'Marcar No Asistió' : 'Marcar No Asistió (4/4)';
        }
        return this.authService.isFuncionario() ? 'Llamar siguiente turno' : 'Llamar Siguiente (FIFO)';
    }

    puedeLlamarTurno(turno: PgTurnoResponseDto): boolean {
        if (this.hayOtroTurnoLlamadoEnSala(turno)) return false;
        if (!this.authService.isFuncionario() || this.esPrioritario(turno)) return true;
        return this.turnosPendientesFIFO[0]?.idTurno === turno.idTurno;
    }

    puedeIniciarAtencion(turno: PgTurnoResponseDto): boolean {
        if (!this.authService.isFuncionario() || this.esPrioritario(turno)) return true;
        return this.turnosPendientesFIFO[0]?.idTurno === turno.idTurno;
    }

    hayOtroTurnoLlamadoEnSala(turno?: PgTurnoResponseDto): boolean {
        if (!turno) return false;
        return this.turnosFiltradosPorSala.some(actual =>
            actual.estado === 'Llamado' &&
            actual.idTurno !== turno.idTurno &&
            this.perteneceAMismaSala(actual, turno)
        );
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

    get turnoActualSala(): PgTurnoResponseDto | null {
        const enAtencion = this.turnosFiltradosPorSala
            .filter(t => t.estado === 'EnAtencion')
            .sort((a, b) => this.fechaTurno(b.dfechaInicioAtencionEn) - this.fechaTurno(a.dfechaInicioAtencionEn));
        if (enAtencion.length) return enAtencion[0];

        const llamado = this.turnosFiltradosPorSala
            .filter(t => t.estado === 'Llamado')
            .sort((a, b) => this.fechaTurno(b.dfechaLlamadoEn) - this.fechaTurno(a.dfechaLlamadoEn));
        return llamado[0] || null;
    }

    get colaEsperaFuncionario(): PgTurnoResponseDto[] {
        return this.turnosPendientesFIFO.filter(t => t.estado === 'EnEspera');
    }

    private fechaTurno(fecha?: string): number {
        const tiempo = fecha ? new Date(fecha).getTime() : Number.NaN;
        return Number.isFinite(tiempo) ? tiempo : 0;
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
        if (this.hayOtroTurnoLlamadoEnSala(siguiente)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Ya hay un turno llamado',
                detail: 'Inicie la atención o marque como no presentado el turno llamado antes de llamar a otro.'
            });
            return;
        }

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

        if (this.hayOtroTurnoLlamadoEnSala(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Ya hay un turno llamado',
                detail: 'Inicie la atención o marque como no presentado el turno llamado antes de llamar a otro.'
            });
            return;
        }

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

            this.turnosService.marcarNoPresentado(t.idTurno, dtoNoPresentado).subscribe({
                next: (actualizado) => {
                    delete this.contadorLlamadas[t.idTurno!];
                    this.persistirContadores();

                    this.messageService.add({
                        severity: 'warn',
                        summary: 'Visitante No Asistió',
                        detail: this.authService.isFuncionario()
                            ? `El turno ${t.scodigo} fue llamado ${maximosLlamados} veces sin presentarse y se marcó como "No Presentado".`
                            : `El solicitante ${t.nombreVisitante} (${t.scodigo}) fue llamado ${maximosLlamados} veces sin presentarse. Se marcó como "No Presentado".`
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

        this.turnosService.llamar(t.idTurno, dtoLlamar).subscribe({
            next: (actualizado) => {
                this.contadorLlamadas[t.idTurno!] = numeroLlamado;
                this.persistirContadores();
                this.anunciarLlamado(actualizado, t);
                this.messageService.add({
                    severity: 'success',
                    summary: `Llamado Registrado (${numeroLlamado}/3)`,
                    detail: this.authService.isFuncionario()
                        ? `Turno ${actualizado.scodigo || t.scodigo} llamado a ${actualizado.nombreSala || t.nombreSala}.`
                        : `Turno ${actualizado.scodigo || t.scodigo} (${actualizado.nombreVisitante || t.nombreVisitante}) llamado a ${actualizado.nombreSala || t.nombreSala}.`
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
        if (!this.puedeIniciarAtencion(t)) {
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

        this.turnosService.iniciarAtencion(t.idTurno, dto).subscribe({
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
            message: this.authService.isFuncionario()
                ? `¿Desea finalizar la atención del turno ${t.scodigo}?`
                : `¿Desea dar por finalizada la atención del turno ${t.scodigo} (${t.nombreVisitante})?`,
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

                this.turnosService.finalizar(t.idTurno!, dto).subscribe({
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
            message: this.authService.isFuncionario()
                ? `¿Confirmar que el turno ${t.scodigo} no se presentó?`
                : `¿Confirmar que el visitante del turno ${t.scodigo} (${t.nombreVisitante}) no se presentó?`,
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

                this.turnosService.marcarNoPresentado(t.idTurno!, dto).subscribe({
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
