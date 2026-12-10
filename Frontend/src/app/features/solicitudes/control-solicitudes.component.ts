import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Table, TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { CheckboxModule } from 'primeng/checkbox';
import { SplitButtonModule } from 'primeng/splitbutton';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MenuItem, MessageService } from 'primeng/api';
import { Subscription } from 'rxjs';
import { TurnosService } from '@/core/services/turnos.service';
import { TurnosExportService, TurnoExportFormato } from '@/core/services/turnos-export.service';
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
        DatePickerModule,
        CheckboxModule,
        TooltipModule,
        SplitButtonModule,
        SgvtiTicketDialogComponent,
        PageHeaderComponent
    ],
    templateUrl: './control-solicitudes.component.html',
    styleUrl: './control-solicitudes.component.css'
})
export class SgvtiControlSolicitudesComponent implements OnInit, OnDestroy {
    filtroEstado: string = 'TODOS';
    filtroSalaSeleccionada: string = 'TODAS';

    /** Fecha operativa consultada por el administrador (por defecto hoy en Caracas). */
    fechaConsulta: Date = this.hoyCaracas();

    /** Fecha de referencia para bloquear la selección de días futuros. */
    readonly hoy = this.hoyCaracas();

    /** Tabla de turnos, usada para respetar la búsqueda global al exportar. */
    @ViewChild('dt') dt?: Table;

    /** Indica si hay una exportación en curso. */
    exportando = false;

    /** Texto actual del buscador global. */
    busquedaGlobal = '';

    /** Opciones del menú de exportación (solo administrador). */
    opcionesExportacion: MenuItem[] = [
        { label: 'CSV (.csv)', icon: 'pi pi-file', command: () => this.exportar('csv') },
        { label: 'Excel (.xlsx)', icon: 'pi pi-file-excel', command: () => this.exportar('xlsx') },
        { label: 'PDF (.pdf)', icon: 'pi pi-file-pdf', command: () => this.exportar('pdf') }
    ];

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
    private pollRespaldo?: ReturnType<typeof setInterval>;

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
        private turnosExportService: TurnosExportService,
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
        this.cargarSalasDisponibles();
        this.cargarMotivosDisponibles();
        if (!this.authService.isFuncionario() && this.permissionService.can('reassign_turno')) {
            this.cargarAgentes();
        }
        this.cargarDatos();

        void this.realtime.conectar();

        this.realtimeSubs.push(
            this.realtime.turnoCreado$.subscribe(turno => this.procesarTurnoCreado(turno)),
            this.realtime.turnoActualizado$.subscribe(turno => this.procesarTurnoActualizado(turno)),
            this.realtime.reconectado$.subscribe(() => this.programarRecarga(true))
        );

        // Red de seguridad: si SignalR se cae, refresca los contadores periódicamente.
        this.pollRespaldo = setInterval(() => {
            if (!this.realtime.conectado) {
                this.cargarDatos();
            }
        }, 15000);
    }

    ngOnDestroy(): void {
        if (this.recargaPendiente) clearTimeout(this.recargaPendiente);
        if (this.pollRespaldo) clearInterval(this.pollRespaldo);
        this.realtimeSubs.forEach(s => s.unsubscribe());
    }

    /**
     * Refresco con debounce: varios eventos seguidos producen una sola consulta.
     * Se vuelve a consultar para respetar los filtros de rol/sala/estado.
     */
    private programarRecarga(inmediata = false): void {
        if (this.recargaPendiente) clearTimeout(this.recargaPendiente);

        this.recargaPendiente = setTimeout(() => {
            this.recargaPendiente = undefined;
            this.cargarDatos();
        }, inmediata ? 0 : 250);
    }

    /**
     * Refleja un turno nuevo de inmediato y deja la recarga como reconciliación.
     */
    private procesarTurnoCreado(turno: PgTurnoResponseDto): void {
        if (!this.turnoPerteneceAFechaConsulta(turno)) return;
        this.turnosService.aplicarTurno(turno);
        this.programarRecarga();
    }

    /**
     * Actualiza el turno en el signal compartido. En particular, refresca
     * `cantidadLlamados` sin mostrar avisos a los demás agentes.
     */
    private procesarTurnoActualizado(turno: PgTurnoResponseDto): void {
        if (!turno?.idTurno) {
            this.programarRecarga(true);
            return;
        }

        if (!this.turnoPerteneceAFechaConsulta(turno)) return;

        this.turnosService.aplicarTurno(turno);
        this.programarRecarga();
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
            return; // El funcionario siempre consulta el día actual.
        }

        const fecha = this.esVistaHistorica ? this.formatearFecha(this.fechaConsulta) : undefined;
        if (this.filtroSalaSeleccionada && this.filtroSalaSeleccionada !== 'TODAS') {
            this.turnosService.listar(fecha, this.filtroSalaSeleccionada).subscribe();
        } else {
            this.turnosService.listar(fecha).subscribe();
        }
    }

    onCambioFiltroSala(): void {
        this.cargarDatos();
    }

    /** Selecciona hoy (0), ayer (-1), anteayer (-2) o cualquier otro día y recarga. */
    seleccionarDia(offset: number): void {
        const hoy = this.hoyCaracas();
        this.fechaConsulta = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + offset);
        this.cargarDatos();
    }

    onCambioFecha(): void {
        this.cargarDatos();
    }

    /** Indica si la fecha consultada no es el día actual. */
    get esVistaHistorica(): boolean {
        return this.formatearFecha(this.fechaConsulta) !== this.formatearFecha(this.hoyCaracas());
    }

    get etiquetaFechaConsulta(): string {
        const hoy = this.hoyCaracas();
        if (this.mismaFecha(this.fechaConsulta, hoy)) return 'Hoy';

        const ayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 1);
        if (this.mismaFecha(this.fechaConsulta, ayer)) return 'Ayer';

        const anteayer = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 2);
        if (this.mismaFecha(this.fechaConsulta, anteayer)) return 'Anteayer';

        return this.fechaConsulta.toLocaleDateString('es-VE', {
            weekday: 'long',
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    }

    /**
     * Fecha de hoy en Caracas como Date local (mismos componentes año/mes/día).
     * Así las comparaciones y el calendario usan siempre el día operativo
     * venezolano, sin importar la zona horaria del dispositivo.
     */
    private hoyCaracas(): Date {
        const partes = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Caracas',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).formatToParts(new Date());

        const valor = (tipo: string): number =>
            Number(partes.find(parte => parte.type === tipo)?.value);

        return new Date(valor('year'), valor('month') - 1, valor('day'));
    }

    /** Formatea una fecha local como YYYY-MM-DD sin desfase de zona horaria. */
    private formatearFecha(fecha: Date): string {
        const y = fecha.getFullYear();
        const m = String(fecha.getMonth() + 1).padStart(2, '0');
        const d = String(fecha.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    /** Fecha de consulta explícita para los archivos exportados (dd/mm/aaaa). */
    private formatearFechaExportacion(fecha: Date): string {
        const d = String(fecha.getDate()).padStart(2, '0');
        const m = String(fecha.getMonth() + 1).padStart(2, '0');
        const y = fecha.getFullYear();
        return `${d}/${m}/${y}`;
    }

    private mismaFecha(a: Date, b: Date): boolean {
        return this.formatearFecha(a) === this.formatearFecha(b);
    }

    /** Determina si un turno pertenece a la fecha consultada actualmente. */
    private turnoPerteneceAFechaConsulta(turno: PgTurnoResponseDto): boolean {
        if (!this.esVistaHistorica) return true;
        const fechaTurno = (turno.dfechaCreadoEn || turno.dfechaCreacion || '').slice(0, 10);
        return fechaTurno === this.formatearFecha(this.fechaConsulta);
    }

    private normalizarEstado(estado?: string | null): string {
        return (estado || '').replace(/[\s_-]/g, '').toLowerCase();
    }

    /** Compara estados tolerando `Llamado`, `LLAMADO`, `llamado`, etc. */
    esEstado(turno: { estado?: string | null } | null | undefined, estado: string): boolean {
        return this.normalizarEstado(turno?.estado) === this.normalizarEstado(estado);
    }

    esEnEspera(turno: PgTurnoResponseDto): boolean {
        return this.esEstado(turno, 'EnEspera');
    }

    esLlamado(turno: PgTurnoResponseDto): boolean {
        return this.esEstado(turno, 'Llamado');
    }

    esEnAtencion(turno: PgTurnoResponseDto): boolean {
        return this.esEstado(turno, 'EnAtencion');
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
            : base.filter(t => this.esEstado(t, this.filtroEstado));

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
            .filter(t => this.esEnEspera(t))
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
        // El receptor solo consulta y reasigna; no opera turnos.
        if (this.authService.isReceptor()) return false;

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
        if (!this.esLlamado(turno)) return false;
        return this.puedeOperarTurno(turno);
    }

    /**
     * El administrador puede operar cualquier turno.
     * Un funcionario solo puede operar el turno que él mismo llamó.
     */
    puedeOperarTurno(turno: PgTurnoResponseDto): boolean {
        // El receptor solo consulta y reasigna; no opera turnos.
        if (this.authService.isReceptor()) return false;

        if (!this.authService.isFuncionario()) return true;

        const miId = this.authService.idFuncionario();
        return !!miId && Number(turno.funcionarioId) === Number(miId);
    }

    esPrioritario(turno: PgTurnoResponseDto): boolean {
        return turno.sprioridad?.trim().toLowerCase() === 'prioritario';
    }

    puedeReasignarAtencion(turno: PgTurnoResponseDto): boolean {
        if (!this.permissionService.can('reassign_turno')) return false;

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
        const nombreSala = (salaDestino?.snombre || '')
            .replace(/\s+/g, '')
            .toLocaleLowerCase();
        const esSalaReclamo = nombreSala.includes('reclamo');
        const esMotivoPrioritario =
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
        if (!turno?.idTurno || !salaId || !this.permissionService.can('reassign_turno') ||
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
        return this.turnosFiltradosPorSala.filter(t => this.esEnEspera(t)).length;
    }

    get turnosLlamadosCount(): number {
        return this.turnosFiltradosPorSala.filter(t => this.esLlamado(t)).length;
    }

    get turnosEnAtencionCount(): number {
        return this.turnosFiltradosPorSala.filter(t => this.esEnAtencion(t)).length;
    }

    get turnosAtendidosCount(): number {
        return this.turnosFiltradosPorSala.filter(t => this.esEstado(t, 'Atendido')).length;
    }

    get turnosNoPresentadosCount(): number {
        return this.turnosFiltradosPorSala.filter(t => this.esEstado(t, 'NoPresentado')).length;
    }

    get turnosTransferidosCount(): number {
        return this.turnosFiltradosPorSala.filter(t => this.esEstado(t, 'Transferido')).length;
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
            (this.esLlamado(t) || this.esEnAtencion(t))
        );

        const enAtencion = activos
            .filter(t => this.esEnAtencion(t))
            .sort((a, b) => this.fechaTurno(b.dfechaInicioAtencionEn) - this.fechaTurno(a.dfechaInicioAtencionEn));
        if (enAtencion.length) return enAtencion[0];

        const llamados = activos
            .filter(t => this.esLlamado(t))
            .sort((a, b) => this.fechaTurno(b.dfechaLlamadoEn) - this.fechaTurno(a.dfechaLlamadoEn));
        return llamados[0] || null;
    }

    get colaEsperaFuncionario(): PgTurnoResponseDto[] {
        return this.turnosPendientesFIFO.filter(t => this.esEnEspera(t));
    }

    private fechaTurno(fecha?: string): number {
        const tiempo = fecha ? new Date(fecha).getTime() : Number.NaN;
        return Number.isFinite(tiempo) ? tiempo : 0;
    }

    /** Cantidad real de llamados registrada por el backend para el turno. */
    getCantidadLlamados(turno?: PgTurnoResponseDto | null): number {
        return turno?.cantidadLlamados ?? 0;
    }

    /**
     * El nombre del visitante se muestra al agente recién después del primer
     * llamado, para no exponer datos personales antes de que le toque.
     */
    puedeMostrarNombreVisitante(turno?: PgTurnoResponseDto | null): boolean {
        if (!turno) return false;
        return (turno.cantidadLlamados || 0) > 0 || this.esLlamado(turno) || this.esEnAtencion(turno);
    }

    onGlobalFilter(table: any, event: Event): void {
        const valor = (event.target as HTMLInputElement).value;
        this.busquedaGlobal = valor;
        table.filterGlobal(valor, 'contains');
    }

    /**
     * Exporta el listado actual (respetando fecha, sala, estado y búsqueda)
     * a CSV, Excel o PDF. Solo disponible para el administrador.
     */
    async exportar(formato: TurnoExportFormato): Promise<void> {
        if (this.authService.isFuncionario() || this.exportando) return;

        const turnos = this.dt?.filteredValue ?? this.turnosFiltrados;
        if (!turnos || turnos.length === 0) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Sin resultados',
                detail: 'No hay turnos para exportar con los filtros actuales.'
            });
            return;
        }

        this.exportando = true;
        try {
            const sala = this.filtroSalaSeleccionada && this.filtroSalaSeleccionada !== 'TODAS'
                ? (this.opcionesSalas.find(opcion => opcion.value === this.filtroSalaSeleccionada)?.label
                    || this.filtroSalaSeleccionada)
                : 'Todas las salas';

            await this.turnosExportService.exportar(formato, turnos, {
                fecha: this.formatearFechaExportacion(this.fechaConsulta),
                sala,
                estado: this.filtroEstado === 'TODOS' ? 'Todos' : this.filtroEstado,
                busqueda: this.busquedaGlobal.trim() || undefined,
                total: turnos.length
            });

            this.messageService.add({
                severity: 'success',
                summary: 'Exportación lista',
                detail: `Se descargó el archivo en formato ${formato.toUpperCase()}.`
            });
        } catch (error) {
            console.error('Error al exportar turnos:', error);
            this.messageService.add({
                severity: 'error',
                summary: 'Error al exportar',
                detail: 'No se pudo generar el archivo. Intente nuevamente.'
            });
        } finally {
            this.exportando = false;
        }
    }

    getSeverity(estado?: string | null): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
        switch (this.normalizarEstado(estado)) {
            case 'enespera':
                return 'warn';
            case 'llamado':
                return 'info';
            case 'enatencion':
                return 'success';
            case 'atendido':
            case 'transferido':
                return 'secondary';
            case 'nopresentado':
            case 'cancelado':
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
        if (this.authService.isReceptor()) return;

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
        if (this.authService.isReceptor()) return;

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

        const numeroLlamado = this.getCantidadLlamados(t) + 1;

        const dtoLlamar: PgTurnoCambioEstadoDto = {
            funcionarioId,
            detalle: null,
            motivo: null
        };

        this.turnosService.llamar(t.idTurno, dtoLlamar).subscribe({
            next: (actualizado) => {
                const totalLlamados = actualizado.cantidadLlamados ?? numeroLlamado;
                this.messageService.add({
                    severity: 'success',
                    summary: `Llamado Registrado (${totalLlamados})`,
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
        if (this.authService.isReceptor()) return;
        if (!this.esLlamado(t)) {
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
        if (this.authService.isReceptor()) return;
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
        if (this.authService.isReceptor()) return;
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
        if (!t.idTurno || !this.permissionService.can('reassign_turno')) return;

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
