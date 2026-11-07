import { Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
    PgTurnoResponseDto,
    PgTurnoCreateDto,
    PgTurnoCambioEstadoDto,
    PgTurnoPublicoDto,
    PgResumenDiarioDto,
    PgVisitanteResponseDto,
    PgVisitanteCreateDto,
    PgVisitanteUpdateDto,
    PgVisitaCreateDto,
    PgVisitaResponseDto,
    PgFuncionarioResponseDto,
    PgFuncionarioCreateDto,
    PgFuncionarioUpdateDto,
    PgSalaResponseDto,
    PgSalaCreateDto,
    PgSalaUpdateDto,
    PgRolResponseDto,
    PgRolCreateDto,
    PgRolUpdateDto,
    PgTipoAtencionResponseDto,
    PgTipoAtencionCreateDto,
    PgTipoAtencionUpdateDto,
    PgEstadoTurnoResponseDto
} from '../models/sgvti.models';

@Injectable({
    providedIn: 'root'
})
export class SgvtiService {
    private readonly baseUrl = environment.apiUrl;

    // Signals para estado reactivo
    turnos = signal<PgTurnoResponseDto[]>([]);
    colaEspera = signal<PgTurnoResponseDto[]>([]);
    pantallaPublica = signal<PgTurnoPublicoDto[]>([]);
    resumenDiario = signal<PgResumenDiarioDto | null>(null);
    visitantes = signal<PgVisitanteResponseDto[]>([]);
    salas = signal<PgSalaResponseDto[]>([]);
    roles = signal<PgRolResponseDto[]>([]);
    tiposAtencion = signal<PgTipoAtencionResponseDto[]>([]);
    loading = signal<boolean>(false);

    // Computed signals
    turnosEnEspera = computed(() => this.turnos().filter(t => t.estado === 'EnEspera'));
    turnosLlamados = computed(() => this.turnos().filter(t => t.estado === 'Llamado'));
    turnosEnAtencion = computed(() => this.turnos().filter(t => t.estado === 'EnAtencion'));
    turnosAtendidos = computed(() => this.turnos().filter(t => t.estado === 'Atendido'));

    constructor(private http: HttpClient) {
        this.cargarTodo();
    }

    cargarTodo(): void {
        this.cargarTurnos();
        this.cargarColaEspera();
        this.cargarPantallaPublica();
        this.cargarResumenDiario();
        this.cargarSalas();
        this.cargarRoles();
        this.cargarTiposAtencion();
    }

    // ==========================================
    // 🎫 TURNOS (Endpoints /Turnos)
    // ==========================================

    /**
     * GET /Turnos?fecha=&salaId=&estado=
     */
    cargarTurnos(fecha?: string, salaId?: number | string, estado?: string): void {
        this.loading.set(true);
        let params = new HttpParams();
        if (fecha) params = params.set('fecha', fecha);
        if (salaId !== undefined && salaId !== null && salaId !== '' && salaId !== 'TODAS') {
            params = params.set('salaId', salaId.toString());
        }
        if (estado && estado !== 'TODOS') params = params.set('estado', estado);

        this.http.get<PgTurnoResponseDto[]>(`${this.baseUrl}/Turnos`, { params })
            .pipe(
                catchError(err => {
                    console.error('Error al cargar turnos desde el backend SGVTI:', err);
                    return of([]);
                })
            )
            .subscribe(data => {
                this.turnos.set(data || []);
                this.loading.set(false);
            });
    }

    obtenerTurnoPorId(id: number): Observable<PgTurnoResponseDto> {
        return this.http.get<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}`);
    }

    /**
     * GET /Turnos/cola-espera?salaId=
     */
    cargarColaEspera(salaId?: number | string): Observable<PgTurnoResponseDto[]> {
        let params = new HttpParams();
        if (salaId !== undefined && salaId !== null && salaId !== '' && salaId !== 'TODAS') {
            params = params.set('salaId', salaId.toString());
        }
        return this.http.get<PgTurnoResponseDto[]>(`${this.baseUrl}/Turnos/cola-espera`, { params })
            .pipe(
                tap(data => this.colaEspera.set(data || [])),
                catchError(err => {
                    console.error('Error al cargar cola de espera:', err);
                    return of([]);
                })
            );
    }

    /**
     * GET /Turnos/pantalla-publica?limite=
     */
    cargarPantallaPublica(limite: number = 20): Observable<PgTurnoPublicoDto[]> {
        const params = new HttpParams().set('limite', limite.toString());
        return this.http.get<PgTurnoPublicoDto[]>(`${this.baseUrl}/Turnos/pantalla-publica`, { params })
            .pipe(
                tap(data => this.pantallaPublica.set(data || [])),
                catchError(err => {
                    console.error('Error al cargar pantalla pública:', err);
                    return of([]);
                })
            );
    }

    /**
     * GET /Turnos/resumen-diario?fecha=
     */
    cargarResumenDiario(fecha?: string): Observable<PgResumenDiarioDto | null> {
        let params = new HttpParams();
        if (fecha) params = params.set('fecha', fecha);
        return this.http.get<PgResumenDiarioDto>(`${this.baseUrl}/Turnos/resumen-diario`, { params })
            .pipe(
                tap(res => this.resumenDiario.set(res)),
                catchError(err => {
                    console.error('Error al cargar resumen diario:', err);
                    return of(null);
                })
            );
    }

    /**
     * POST /Turnos
     */
    crearTurno(dto: PgTurnoCreateDto): Observable<PgTurnoResponseDto> {
        return this.http.post<PgTurnoResponseDto>(`${this.baseUrl}/Turnos`, dto).pipe(
            tap(nuevo => {
                this.turnos.update(list => [nuevo, ...list]);
                this.cargarColaEspera().subscribe();
                this.cargarPantallaPublica().subscribe();
                this.cargarResumenDiario().subscribe();
            })
        );
    }

    /**
     * PUT /Turnos/{id}/llamar
     */
    llamarTurno(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}/llamar`, dto).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => t.idTurno === id ? actualizado : t));
                this.cargarColaEspera().subscribe();
                this.cargarPantallaPublica().subscribe();
                this.cargarResumenDiario().subscribe();
            })
        );
    }

    /**
     * PUT /Turnos/{id}/iniciar-atencion
     */
    iniciarAtencion(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}/iniciar-atencion`, dto).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => t.idTurno === id ? actualizado : t));
                this.cargarColaEspera().subscribe();
                this.cargarPantallaPublica().subscribe();
                this.cargarResumenDiario().subscribe();
            })
        );
    }

    /**
     * PUT /Turnos/{id}/finalizar
     */
    finalizarAtencion(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}/finalizar`, dto).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => t.idTurno === id ? actualizado : t));
                this.cargarColaEspera().subscribe();
                this.cargarPantallaPublica().subscribe();
                this.cargarResumenDiario().subscribe();
            })
        );
    }

    /**
     * PUT /Turnos/{id}/no-presentado
     */
    marcarNoPresentado(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}/no-presentado`, dto).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => t.idTurno === id ? actualizado : t));
                this.cargarColaEspera().subscribe();
                this.cargarPantallaPublica().subscribe();
                this.cargarResumenDiario().subscribe();
            })
        );
    }

    /**
     * PUT /Turnos/{id}/cancelar
     */
    cancelarTurno(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}/cancelar`, dto).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => t.idTurno === id ? actualizado : t));
                this.cargarColaEspera().subscribe();
                this.cargarPantallaPublica().subscribe();
                this.cargarResumenDiario().subscribe();
            })
        );
    }

    // ==========================================
    // 👤 VISITANTES (Endpoints /Visitantes)
    // ==========================================

    cargarVisitantes(busqueda?: string): void {
        let params = new HttpParams();
        if (busqueda) params = params.set('busqueda', busqueda);
        this.http.get<PgVisitanteResponseDto[]>(`${this.baseUrl}/Visitantes`, { params })
            .pipe(
                catchError(err => {
                    console.error('Error al cargar visitantes:', err);
                    return of([]);
                })
            )
            .subscribe(data => this.visitantes.set(data || []));
    }

    buscarVisitantePorCedula(nacionalidad: string, cedula: number): Observable<PgVisitanteResponseDto | null> {
        return this.http.get<PgVisitanteResponseDto>(`${this.baseUrl}/Visitantes/cedula/${nacionalidad}/${cedula}`)
            .pipe(
                catchError((err: HttpErrorResponse) => {
                    if (err.status === 404) {
                        return of(null);
                    }
                    return throwError(() => err);
                })
            );
    }

    crearVisitante(dto: PgVisitanteCreateDto): Observable<PgVisitanteResponseDto> {
        return this.http.post<PgVisitanteResponseDto>(`${this.baseUrl}/Visitantes`, dto).pipe(
            tap(nuevo => this.visitantes.update(list => [nuevo, ...list]))
        );
    }

    actualizarVisitante(id: number, dto: PgVisitanteUpdateDto): Observable<PgVisitanteResponseDto> {
        return this.http.put<PgVisitanteResponseDto>(`${this.baseUrl}/Visitantes/${id}`, dto).pipe(
            tap(actualizado => this.visitantes.update(list => list.map(v => v.idVisitante === id ? actualizado : v)))
        );
    }

    // ==========================================
    // 📋 VISITAS (Endpoints /Visitas)
    // ==========================================

    crearVisita(dto: PgVisitaCreateDto): Observable<PgVisitaResponseDto> {
        return this.http.post<PgVisitaResponseDto>(`${this.baseUrl}/Visitas`, dto);
    }

    obtenerVisitaPorId(id: number): Observable<PgVisitaResponseDto> {
        return this.http.get<PgVisitaResponseDto>(`${this.baseUrl}/Visitas/${id}`);
    }

    obtenerVisitasPorVisitante(visitanteId: number): Observable<PgVisitaResponseDto[]> {
        return this.http.get<PgVisitaResponseDto[]>(`${this.baseUrl}/Visitas/visitante/${visitanteId}`);
    }

    // ==========================================
    // 🏛️ FUNCIONARIOS (Endpoints /Funcionarios)
    // ==========================================

    cargarFuncionarios(soloActivos: boolean = true): Observable<PgFuncionarioResponseDto[]> {
        const params = new HttpParams().set('soloActivos', soloActivos.toString());
        return this.http.get<PgFuncionarioResponseDto[]>(`${this.baseUrl}/Funcionarios`, { params });
    }

    buscarFuncionarioPorCedula(nacionalidad: string, cedula: number): Observable<PgFuncionarioResponseDto | null> {
        return this.http.get<PgFuncionarioResponseDto>(`${this.baseUrl}/Funcionarios/cedula/${nacionalidad}/${cedula}`)
            .pipe(
                catchError((err: HttpErrorResponse) => {
                    if (err.status === 404) {
                        return of(null);
                    }
                    return throwError(() => err);
                })
            );
    }

    crearFuncionario(dto: PgFuncionarioCreateDto): Observable<PgFuncionarioResponseDto> {
        return this.http.post<PgFuncionarioResponseDto>(`${this.baseUrl}/Funcionarios`, dto);
    }

    actualizarFuncionario(id: number, dto: PgFuncionarioUpdateDto): Observable<PgFuncionarioResponseDto> {
        return this.http.put<PgFuncionarioResponseDto>(`${this.baseUrl}/Funcionarios/${id}`, dto);
    }

    // ==========================================
    // 🏢 SALAS (Endpoints /Salas)
    // ==========================================

    cargarSalas(soloActivas: boolean = true): Observable<PgSalaResponseDto[]> {
        const params = new HttpParams().set('soloActivas', soloActivas.toString());
        return this.http.get<PgSalaResponseDto[]>(`${this.baseUrl}/Salas`, { params }).pipe(
            tap(data => this.salas.set(data || [])),
            catchError(err => {
                console.error('Error al cargar salas:', err);
                return of([]);
            })
        );
    }

    crearSala(dto: PgSalaCreateDto): Observable<PgSalaResponseDto> {
        return this.http.post<PgSalaResponseDto>(`${this.baseUrl}/Salas`, dto).pipe(
            tap(nueva => this.salas.update(list => [...list, nueva]))
        );
    }

    actualizarSala(id: number, dto: PgSalaUpdateDto): Observable<PgSalaResponseDto> {
        return this.http.put<PgSalaResponseDto>(`${this.baseUrl}/Salas/${id}`, dto).pipe(
            tap(actualizada => this.salas.update(list => list.map(s => s.idSala === id ? actualizada : s)))
        );
    }

    desactivarSala(id: number): Observable<any> {
        return this.http.delete(`${this.baseUrl}/Salas/${id}`).pipe(
            tap(() => this.salas.update(list => list.filter(s => s.idSala !== id)))
        );
    }

    // ==========================================
    // 👥 ROLES (Endpoints /Roles)
    // ==========================================

    cargarRoles(): Observable<PgRolResponseDto[]> {
        return this.http.get<PgRolResponseDto[]>(`${this.baseUrl}/Roles`).pipe(
            tap(data => this.roles.set(data || [])),
            catchError(err => {
                console.error('Error al cargar roles:', err);
                return of([]);
            })
        );
    }

    crearRol(dto: PgRolCreateDto): Observable<PgRolResponseDto> {
        return this.http.post<PgRolResponseDto>(`${this.baseUrl}/Roles`, dto).pipe(
            tap(nuevo => this.roles.update(list => [...list, nuevo]))
        );
    }

    actualizarRol(id: number, dto: PgRolUpdateDto): Observable<PgRolResponseDto> {
        return this.http.put<PgRolResponseDto>(`${this.baseUrl}/Roles/${id}`, dto).pipe(
            tap(actualizado => this.roles.update(list => list.map(r => r.idRol === id ? actualizado : r)))
        );
    }

    // ==========================================
    // 🏷️ TIPOS DE ATENCIÓN (Endpoints /TiposAtencion)
    // ==========================================

    cargarTiposAtencion(soloActivos: boolean = true): Observable<PgTipoAtencionResponseDto[]> {
        const params = new HttpParams().set('soloActivos', soloActivos.toString());
        return this.http.get<PgTipoAtencionResponseDto[]>(`${this.baseUrl}/TiposAtencion`, { params }).pipe(
            tap(data => this.tiposAtencion.set(data || [])),
            catchError(err => {
                console.error('Error al cargar tipos de atención:', err);
                return of([]);
            })
        );
    }

    crearTipoAtencion(dto: PgTipoAtencionCreateDto): Observable<PgTipoAtencionResponseDto> {
        return this.http.post<PgTipoAtencionResponseDto>(`${this.baseUrl}/TiposAtencion`, dto).pipe(
            tap(nuevo => this.tiposAtencion.update(list => [...list, nuevo]))
        );
    }

    actualizarTipoAtencion(id: number, dto: PgTipoAtencionUpdateDto): Observable<PgTipoAtencionResponseDto> {
        return this.http.put<PgTipoAtencionResponseDto>(`${this.baseUrl}/TiposAtencion/${id}`, dto).pipe(
            tap(actualizado => this.tiposAtencion.update(list => list.map(t => t.idTipoAtencion === id ? actualizado : t)))
        );
    }

    // ==========================================
    // 🔄 ESTADOS DE TURNO (Endpoints /EstadosTurno)
    // ==========================================

    cargarEstadosTurno(): Observable<PgEstadoTurnoResponseDto[]> {
        return this.http.get<PgEstadoTurnoResponseDto[]>(`${this.baseUrl}/EstadosTurno`).pipe(
            catchError(err => {
                console.error('Error al cargar estados de turno:', err);
                return of([]);
            })
        );
    }
}
