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
import { CheckboxModule } from 'primeng/checkbox';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { Subscription } from 'rxjs';
import { TurnosService } from '@/core/services/turnos.service';
import { SalasService } from '@/core/services/salas.service';
import { CatalogosService } from '@/core/services/catalogos.service';
import { FuncionariosService } from '@/core/services/funcionarios.service';
import { RealtimeService } from '@/core/realtime/realtime.service';
import { PgTurnoResponseDto, PgTurnoCambioEstadoDto } from '@/core/models/turno.model';
import { PgTipoAtencionResponseDto } from '@/core/models/tipo-atencion.model';
import { PgFuncionarioResponseDto } from '@/core/models/funcionario.model';
import { SgvtiTicketDialogComponent } from '@/shared/components/ticket-dialog/ticket-dialog.component';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';
import { AuthService, ROL_IDS } from '@/core/auth/auth.service';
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
        CheckboxModule,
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
    modalReasignacionVisible = false;
    turnoParaReasignar: PgTurnoResponseDto | null = null;
    salaDestinoId: number | null = null;
    tipoAtencionDestinoId: number | null = null;
    prioridadTransferencia = false;
    transferenciaEnCurso = false;
    motivosDisponibles: PgTipoAtencionResponseDto[] = [];

    private realtimeSubs: Subscription[] = [];
    private recargaPendiente?: ReturnType<typeof setTimeout>;

    // 2.c: Registro informativo de llamadas por idTurno, persistido localmente (sin límite)
    contadorLlamadas: Record<number, number> = {};

    // Evita que un doble clic dispare dos reclamos del siguiente turno.
    llamadaEnCurso = false;

    opcionesSalas: { label: string; value: string }[] = [
        { label: 'Todas las Salas', value: 'TODAS' }
    ];

    // Agentes disponibles para que el administrador asigne o reasigne turnos.
    opcionesAgentes: { label: string; value: number }[] = [];
    agenteDestinoId: number | null = null;
    agenteAsignado: Record<number, number | null> = {};

    constructor(
        public turnosService: TurnosService,
        public salasService: SalasService,
        public catalogosService: CatalogosService,
        public funcionariosService: FuncionariosService,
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
        return 'Gestión del flujo de atención: orden de llegada (FIFO), llamados sin límite, atención y finalización de turnos.';
    }

    ngOnInit(): void {
        this.cargarContadoresAlmacenados();
        this.cargarSalasDisponibles();
        this.cargarMotivosDisponibles();
        if (!this.authService.isFuncionario() && this.permissionService.can('call_turno')) {
            this.cargarAgentes();
        }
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

    private cargarMotivosDisponibles(): void {
        this.catalogosService.listarTiposAtencion(true).subscribe({
            next: motivos => this.motivosDisponibles = motivos,
            error: err => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error al cargar motivos',
                    detail: getApiErrorMessage(err, 'No se pudieron cargar los motivos de las salas.')
                });
            }
        });
    }

    /**
     * Carga los funcionarios activos con rol Funcionario para asignar/reasignar turnos.
     * Solo lo usa el administrador; un funcionario nunca reasigna turnos.
     */
    private cargarAgentes(): void {
        this.funcionariosService.listar(true).subscribe({
            next: (funcionarios) => {
                this.opcionesAgentes = (funcionarios || [])
                    .filter(f => Number(f.rolId) === ROL_IDS.funcionario && !!f.idFuncionario)
                    .map(f => ({
                        label: this.etiquetaAgente(f),
                        value: Number(f.idFuncionario)
                    }))
                    .sort((a, b) => a.label.localeCompare(b.label));
            },
            error: () => {
                // Si falla la carga, el administrador puede seguir operando sin reasignar.
                this.opcionesAgentes = [];
            }
        });
    }

    private etiquetaAgente(f: PgFuncionarioResponseDto): string {
        // Se identifica al agente por su alias (usuario) y su sala, no por el nombre.
        const alias = f.saliasFuncionario?.trim() || `Funcionario #${f.idFuncionario}`;
        const sala = f.nombreSala?.trim() || (f.salaId ? `Sala #${f.salaId}` : 'Sin sala');
        return `${alias} · ${sala}`;
    }

    /**
     * Identifica al agente de un turno por alias + sala (no por su nombre).
     */
    private etiquetaTurnoAgente(t: PgTurnoResponseDto): string {
        const alias = t.saliasFuncionario?.trim();
        if (!alias) return t.nombreFuncionario?.trim() || 'el agente seleccionado';

        const sala = t.nombreSala?.trim();
        return sala ? `${alias} · ${sala}` : alias;
    }

    /**
     * 2.a: Filtrado por sala del usuario en sesión
     * Si el rol es Funcionario, se inyecta automáticamente su salaId desde /Profile/me
     */
    cargarDatos(): void {
        const salaId = this.authService.assignedSalaId();
        if (this.authService.isFuncionario()) {
            const miId = this.authService.idFuncionario();
            if (salaId || miId) {
                this.turnosService.listar(undefined, salaId ?? undefined, undefined, miId ?? undefined).subscribe();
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
     * Turnos filtrados según la sala.
     * Un funcionario también ve los turnos que le reasignaron desde otra sala.
     */
    get turnosFiltradosPorSala(): PgTurnoResponseDto[] {
        const todos = this.turnosService.turnos();
        const user = this.authService.currentUser();

        if (this.authService.isFuncionario()) {
            const miSalaId = this.authService.assignedSalaId();
            const miId = this.authService.idFuncionario();
            if (!miSalaId && !miId) return [];

            return todos.filter(t =>
                (!!miSalaId && Number(t.salaId) === Number(miSalaId)) ||
                (!!user?.nombreSala && t.nombreSala === user.nombreSala) ||
                (!!miId && Number(t.funcionarioId) === Number(miId))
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
     * Prioriza los turnos preferenciales y conserva FIFO entre turnos del mismo nivel.
     */
    get turnosEnEsperaFIFO(): PgTurnoResponseDto[] {
        return this.turnosFiltradosPorSala
            .filter(t => t.estado === 'EnEspera')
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

    /** Alias de compatibilidad: la cola FIFO solo contiene turnos EnEspera. */
    get turnosPendientesFIFO(): PgTurnoResponseDto[] {
        return this.turnosEnEsperaFIFO;
    }

    get etiquetaAccionFIFO(): string {
        return this.authService.isFuncionario() ? 'Llamar siguiente turno' : 'Llamar Siguiente (FIFO)';
    }

    puedeLlamarTurno(turno: PgTurnoResponseDto): boolean {
        // El administrador puede llamar cualquier turno, incluso si ya tiene
        // varios activos en modo supervisión.
        if (!this.authService.isFuncionario()) return true;

        const miTurno = this.turnoActualAgente;
        if (miTurno && miTurno.idTurno !== turno.idTurno) return false;

        // Repetir el llamado del turno propio siempre está permitido.
        if (miTurno && miTurno.idTurno === turno.idTurno) return true;

        if (this.esPrioritario(turno)) return true;
        return this.turnosEnEsperaFIFO[0]?.idTurno === turno.idTurno;
    }

    puedeIniciarAtencion(turno: PgTurnoResponseDto): boolean {
        if (turno.estado !== 'Llamado') return false;
        return this.puedeOperarTurno(turno);
    }

    /**
     * El administrador puede operar cualquier turno.
     * Un funcionario solo puede operar el turno que él mismo llamó.
     */
    puedeOperarTurno(turno: PgTurnoResponseDto): boolean {
        if (!this.authService.isFuncionario()) return true;

        const miId = this.authService.idFuncionario();
        return !!miId && Number(turno.funcionarioId) === Number(miId);
    }

    private esPrioritario(turno: PgTurnoResponseDto): boolean {
        return turno.sprioridad?.trim().toLowerCase() === 'prioritario';
    }

    puedeReasignarAtencion(turno: PgTurnoResponseDto): boolean {
        const estado = (turno.estado || '').replace(/[\s_-]/g, '').toLowerCase();
        return estado === 'enespera' || estado === 'llamado';
    }

    salasDestino(turno: PgTurnoResponseDto) {
        return this.salasService.salas().filter(sala => Number(sala.idSala) !== Number(turno.salaId));
    }

    get motivosDestino(): PgTipoAtencionResponseDto[] {
        if (!this.salaDestinoId) return [];

        return this.motivosDisponibles.filter(motivo =>
            motivo.benabled !== false &&
            Number(motivo.salaId) === Number(this.salaDestinoId)
        );
    }

    cambiarSalaDestino(salaId: number | null): void {
        this.salaDestinoId = salaId;
        this.tipoAtencionDestinoId = null;
    }

    prioridadObligatoriaEnDestino(): boolean {
        const salaDestino = this.salasService.salas().find(
            sala => Number(sala.idSala) === Number(this.salaDestinoId)
        );
        const motivoDestino = this.motivosDestino.find(
            motivo => Number(motivo.idTipoAtencion) === Number(this.tipoAtencionDestinoId)
        );
        const nombreSala = (salaDestino?.snombre || '').trim().toLocaleLowerCase();
        const esSalaReclamo = nombreSala === 'reclamo' || nombreSala === 'reclamos';
        const esMotivoPrioritario =
            motivoDestino?.idTipoAtencion === 12 ||
            (motivoDestino?.snombre || '').trim().toLocaleLowerCase() === 'calidad de testigos';

        return esSalaReclamo && esMotivoPrioritario;
    }

    abrirDialogoReasignacion(turno: PgTurnoResponseDto): void {
        if (!this.puedeReasignarAtencion(turno)) return;
        this.turnoParaReasignar = turno;
        this.salaDestinoId = null;
        this.tipoAtencionDestinoId = null;
        this.prioridadTransferencia = this.esPrioritario(turno);
        this.modalReasignacionVisible = true;
    }

    confirmarReasignacion(): void {
        const turno = this.turnoParaReasignar;
        const salaId = this.salaDestinoId;
        const tipoAtencionId = this.tipoAtencionDestinoId;
        if (!turno?.idTurno || !salaId || this.authService.isFuncionario() ||
            !this.puedeReasignarAtencion(turno) || Number(salaId) === Number(turno.salaId) ||
            !tipoAtencionId || !this.motivosDestino.some(
                motivo => Number(motivo.idTipoAtencion) === Number(tipoAtencionId)
            )) {
            return;
        }

        this.transferenciaEnCurso = true;
        this.turnosService.reasignarAtencion(turno.idTurno, {
            salaId: Number(salaId),
            tipoAtencionId: Number(tipoAtencionId),
            prioritario: this.prioridadTransferencia || this.prioridadObligatoriaEnDestino()
        }).subscribe({
            next: nuevoTurno => {
                this.modalReasignacionVisible = false;
                this.turnoParaReasignar = null;
                this.salaDestinoId = null;
                this.tipoAtencionDestinoId = null;
                this.messageService.add({
                    severity: 'success',
                    summary: 'Solicitud transferida',
                    detail: `El turno ${turno.scodigo} fue marcado como Transferido. Se creó el turno ${nuevoTurno.scodigo || ''} en ${nuevoTurno.nombreSala || 'la sala seleccionada'} con motivo ${nuevoTurno.nombreTipoAtencion || 'seleccionado'}${nuevoTurno.sprioridad === 'Prioritario' ? ' y prioridad' : ''}.`
                });
                this.cargarDatos();
                this.transferenciaEnCurso = false;
            },
            error: err => {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error al transferir',
                    detail: err?.status === 404
                        ? 'No se encontró el turno o la API activa aún no tiene publicada la operación de transferencia. Verifique el turno y despliegue/reinicie el backend actualizado.'
                        : getApiErrorMessage(err, 'No se pudo transferir el turno.')
                });
                this.transferenciaEnCurso = false;
            }
        });
    }

    /** Indica si el turno pertenece a una sala distinta a la del funcionario. */
    esTurnoDeOtraSala(turno: PgTurnoResponseDto): boolean {
        const miSalaId = this.authService.assignedSalaId();
        return !!miSalaId && Number(turno.salaId) !== Number(miSalaId);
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

    /**
     * Turno activo del agente en sesión (no de toda la sala).
     * Permite que varios agentes de la misma sala atiendan turnos a la vez.
     */
    get turnoActualAgente(): PgTurnoResponseDto | null {
        const miId = this.authService.idFuncionario();
        if (!miId) return null;

        const activos = this.turnosFiltradosPorSala.filter(t =>
            Number(t.funcionarioId) === Number(miId) &&
            (t.estado === 'Llamado' || t.estado === 'EnAtencion')
        );

        const enAtencion = activos
            .filter(t => t.estado === 'EnAtencion')
            .sort((a, b) => this.fechaTurno(b.dfechaInicioAtencionEn) - this.fechaTurno(a.dfechaInicioAtencionEn));
        if (enAtencion.length) return enAtencion[0];

        const llamados = activos
            .filter(t => t.estado === 'Llamado')
            .sort((a, b) => this.fechaTurno(b.dfechaLlamadoEn) - this.fechaTurno(a.dfechaLlamadoEn));
        return llamados[0] || null;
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
            case 'Transferido':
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
            case 'transferido':
                return 'Transferido';
            default:
                return estado || 'En Espera';
        }
    }

    /**
     * 2.c: Llamar al siguiente visitante en estricto orden de llegada (FIFO)
     */
    llamarSiguienteFIFO(): void {
        if (this.authService.isFuncionario() && this.turnoActualAgente) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Ya tienes un turno activo',
                detail: 'Finaliza o marca como no presentado tu turno actual antes de llamar a otro.'
            });
            return;
        }

        const siguiente = this.turnosEnEsperaFIFO[0];
        if (!siguiente) {
            this.messageService.add({
                severity: 'info',
                summary: 'Cola Vacía',
                detail: 'No hay visitantes en espera en este momento para la sala.'
            });
            return;
        }

        // El funcionario solo puede llamar en su sala. El administrador usa la
        // sala del siguiente turno (respeta el filtro de sala de la tabla).
        const salaId = this.authService.isFuncionario()
            ? (this.authService.assignedSalaId() ?? siguiente.salaId)
            : siguiente.salaId;

        if (!salaId) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Sala no asignada',
                detail: 'No se pudo determinar la sala del turno a llamar.'
            });
            return;
        }

        this.llamarSiguiente(Number(salaId));
    }

    /**
     * Funcionario en sesión o, para el administrador, el agente seleccionado
     * como destino del llamado.
     */
    private funcionarioParaLlamado(): number | null {
        if (!this.authService.isFuncionario() && this.agenteDestinoId) {
            return Number(this.agenteDestinoId);
        }

        const id = this.authService.idFuncionario();
        if (!id) {
            this.messageService.add({
                severity: 'error',
                summary: 'Sesión sin funcionario',
                detail: 'No se pudo determinar el funcionario en sesión. Vuelva a iniciar sesión.'
            });
            return null;
        }

        return Number(id);
    }

    private idFuncionarioSesion(): number | null {
        const id = this.authService.idFuncionario();
        if (!id) {
            this.messageService.add({
                severity: 'error',
                summary: 'Sesión sin funcionario',
                detail: 'No se pudo determinar el funcionario en sesión. Vuelva a iniciar sesión.'
            });
            return null;
        }

        return Number(id);
    }

    /**
     * Toma el siguiente turno en espera mediante el endpoint atómico.
     * Varios agentes pueden pulsar a la vez y cada uno recibe un turno distinto.
     */
    private llamarSiguiente(salaId: number): void {
        if (this.llamadaEnCurso) return;

        const funcionarioId = this.funcionarioParaLlamado();
        if (!funcionarioId) return;

        this.llamadaEnCurso = true;

        const dto: PgTurnoCambioEstadoDto = {
            funcionarioId,
            detalle: null,
            motivo: null
        };

        this.turnosService.llamarSiguiente(salaId, dto).subscribe({
            next: (actualizado) => {
                this.llamadaEnCurso = false;
                if (actualizado.idTurno) {
                    this.contadorLlamadas[actualizado.idTurno] =
                        (this.contadorLlamadas[actualizado.idTurno] || 0) + 1;
                    this.persistirContadores();
                }

                this.messageService.add({
                    severity: 'success',
                    summary: 'Llamado Registrado',
                    detail: `Turno ${actualizado.scodigo} llamado a ${actualizado.nombreSala || 'la sala'}.`
                });
                this.cargarDatos();
            },
            error: (err) => {
                this.llamadaEnCurso = false;
                const detalle = getApiErrorMessage(err, 'No se pudo llamar al siguiente turno.');
                this.messageService.add({
                    severity: err?.status === 404 ? 'info' : 'error',
                    summary: err?.status === 404 ? 'Cola Vacía' : 'Error en Llamado',
                    detail: detalle
                });
                this.cargarDatos();
            }
        });
    }

    /**
     * 2.b y 2.c: Botón "Llamar":
     * - Toma AUTOMÁTICAMENTE el idFuncionario del usuario en sesión (GET /Profile/me).
     * - Llama PUT /Turnos/{id}/llamar con PgTurnoCambioEstadoDto: { funcionarioId, detalle: null, motivo: null }.
     * - No hay límite de llamados: el contador solo registra cuántas veces se ha llamado.
     */
    ejecutarLlamadoAutomatico(t: PgTurnoResponseDto): void {
        if (!t.idTurno) return;

        if (this.authService.isFuncionario()) {
            const miTurno = this.turnoActualAgente;
            if (miTurno && miTurno.idTurno !== t.idTurno) {
                this.messageService.add({
                    severity: 'warn',
                    summary: 'Ya tienes un turno activo',
                    detail: 'Finaliza o marca como no presentado tu turno actual antes de llamar a otro.'
                });
                return;
            }
        }

        if (!this.puedeLlamarTurno(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Orden de llegada',
                detail: 'Debe atender primero al visitante que llegó antes en su sala.'
            });
            return;
        }

        // Valida que exista un usuario en sesión antes de llamar.
        if (!this.idFuncionarioSesion()) return;

        const funcionarioId = this.funcionarioParaLlamado();
        if (!funcionarioId) return;

        const numeroLlamado = this.getLlamadas(t.idTurno) + 1;

        const dtoLlamar: PgTurnoCambioEstadoDto = {
            funcionarioId,
            detalle: null,
            motivo: null
        };

        this.turnosService.llamar(t.idTurno, dtoLlamar).subscribe({
            next: (actualizado) => {
                this.contadorLlamadas[t.idTurno!] = numeroLlamado;
                this.persistirContadores();
                this.messageService.add({
                    severity: 'success',
                    summary: `Llamado Registrado (${numeroLlamado})`,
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
        if (!this.puedeIniciarAtencion(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Turno de otro agente',
                detail: 'Solo el agente que llamó este turno puede iniciar su atención.'
            });
            return;
        }
        const funcionarioId = this.idFuncionarioSesion();
        if (!funcionarioId) return;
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
        if (!this.puedeOperarTurno(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Turno de otro agente',
                detail: 'Solo el agente asignado puede finalizar este turno.'
            });
            return;
        }
        const funcionarioId = this.idFuncionarioSesion();
        if (!funcionarioId) return;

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
        if (!this.puedeOperarTurno(t)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Turno de otro agente',
                detail: 'Solo el agente asignado puede marcar este turno como no presentado.'
            });
            return;
        }
        const funcionarioId = this.idFuncionarioSesion();
        if (!funcionarioId) return;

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

    /**
     * Reasigna un turno llamado a otro agente. Solo administradores.
     */
    reasignarTurno(t: PgTurnoResponseDto): void {
        if (!t.idTurno || this.authService.isFuncionario()) return;

        const agenteId = this.agenteAsignado[t.idTurno];
        if (!agenteId) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Seleccione un agente',
                detail: 'Debe elegir el agente que recibirá el turno.'
            });
            return;
        }

        if (Number(agenteId) === Number(t.funcionarioId)) {
            this.messageService.add({
                severity: 'info',
                summary: 'Sin cambios',
                detail: 'El turno ya está asignado a ese agente.'
            });
            return;
        }

        this.turnosService.reasignar(t.idTurno, Number(agenteId)).subscribe({
            next: (actualizado) => {
                this.agenteAsignado[t.idTurno!] = null;
                this.messageService.add({
                    severity: 'success',
                    summary: 'Turno reasignado',
                    detail: `El turno ${actualizado.scodigo || t.scodigo} fue asignado a ${this.etiquetaTurnoAgente(actualizado)}.`
                });
                this.cargarDatos();
            },
            error: (err) => {
                const detalle = getApiErrorMessage(err, 'No se pudo reasignar el turno.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error al reasignar',
                    detail: detalle
                });
            }
        });
    }

    abrirComprobante(t: PgTurnoResponseDto): void {
        this.turnoSeleccionado = t;
        this.modalComprobanteVisible = true;
    }
}
