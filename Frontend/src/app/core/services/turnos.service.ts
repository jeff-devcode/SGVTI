import { Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
    PgTurnoResponseDto,
    PgTurnoCreateDto,
    PgTurnoCambioEstadoDto,
    PgTurnoPublicoDto,
    PgResumenDiarioDto,
    PgTurnoReasignarAtencionDto
} from '../models/turno.model';

/**
 * Acceso a datos y estado del dominio de Turnos.
 *
 * Los métodos devuelven Observables: es el componente (o un facade) quien
 * decide cuándo suscribirse. El servicio solo cachea el último resultado.
 */
@Injectable({
    providedIn: 'root'
})
export class TurnosService {
    private readonly baseUrl = environment.apiUrl;

    readonly turnos = signal<PgTurnoResponseDto[]>([]);
    readonly colaEspera = signal<PgTurnoResponseDto[]>([]);
    readonly pantallaPublica = signal<PgTurnoPublicoDto[]>([]);
    readonly resumenDiario = signal<PgResumenDiarioDto | null>(null);
    readonly loading = signal<boolean>(false);

    readonly turnosEnEspera = computed(() => this.turnos().filter(t => this.tieneEstado(t, 'EnEspera')));
    readonly turnosLlamados = computed(() => this.turnos().filter(t => this.tieneEstado(t, 'Llamado')));
    readonly turnosEnAtencion = computed(() => this.turnos().filter(t => this.tieneEstado(t, 'EnAtencion')));
    readonly turnosAtendidos = computed(() => this.turnos().filter(t => this.tieneEstado(t, 'Atendido')));

    constructor(private http: HttpClient) {}

    /** Normaliza las variantes `EnEspera`, `EN_ESPERA`, `en-espera`, etc. */
    normalizarEstado(estado?: string | null): string {
        return (estado || '').replace(/[\s_-]/g, '').toLowerCase();
    }

    tieneEstado(turno: { estado?: string | null } | null | undefined, estado: string): boolean {
        return this.normalizarEstado(turno?.estado) === this.normalizarEstado(estado);
    }

    /**
     * Inserta o actualiza un turno en el estado compartido sin esperar una recarga.
     * Se usa para reflejar los eventos de SignalR en tiempo real.
     */
    aplicarTurno(turno: PgTurnoResponseDto): void {
        if (!turno?.idTurno) return;

        this.turnos.update(lista => {
            const indice = lista.findIndex(t => t.idTurno === turno.idTurno);
            if (indice >= 0) {
                const copia = [...lista];
                copia[indice] = { ...copia[indice], ...turno };
                return copia;
            }
            return [turno, ...lista];
        });
    }

    /**
     * GET /Turnos?fecha=&salaId=&estado=&funcionarioId=
     * Si se envían salaId y funcionarioId, el backend devuelve los turnos de
     * la sala más los reasignados a ese funcionario desde otras salas.
     */
    listar(fecha?: string, salaId?: number | string, estado?: string, funcionarioId?: number | string): Observable<PgTurnoResponseDto[]> {
        let params = new HttpParams();
        if (fecha) params = params.set('fecha', fecha);
        if (salaId !== undefined && salaId !== null && salaId !== '' && salaId !== 'TODAS') {
            params = params.set('salaId', salaId.toString());
        }
        if (estado && estado !== 'TODOS') params = params.set('estado', estado);
        if (funcionarioId !== undefined && funcionarioId !== null && funcionarioId !== '') {
            params = params.set('funcionarioId', funcionarioId.toString());
        }

        this.loading.set(true);
        return this.http.get<PgTurnoResponseDto[]>(`${this.baseUrl}/Turnos`, { params }).pipe(
            tap(data => {
                this.turnos.set(data || []);
                this.loading.set(false);
            }),
            catchError(err => {
                console.error('Error al cargar turnos:', err);
                this.loading.set(false);
                return of([]);
            })
        );
    }

    obtenerPorId(id: number): Observable<PgTurnoResponseDto> {
        return this.http.get<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}`);
    }

    /**
     * GET /Turnos/cola-espera?salaId=
     */
    listarColaEspera(salaId?: number | string): Observable<PgTurnoResponseDto[]> {
        let params = new HttpParams();
        if (salaId !== undefined && salaId !== null && salaId !== '' && salaId !== 'TODAS') {
            params = params.set('salaId', salaId.toString());
        }
        return this.http.get<PgTurnoResponseDto[]>(`${this.baseUrl}/Turnos/cola-espera`, { params }).pipe(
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
    obtenerPantallaPublica(limite = 20): Observable<PgTurnoPublicoDto[]> {
        const params = new HttpParams().set('limite', limite.toString());
        return this.http.get<PgTurnoPublicoDto[]>(`${this.baseUrl}/Turnos/pantalla-publica`, { params }).pipe(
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
    obtenerResumenDiario(fecha?: string): Observable<PgResumenDiarioDto | null> {
        let params = new HttpParams();
        if (fecha) params = params.set('fecha', fecha);
        return this.http.get<PgResumenDiarioDto>(`${this.baseUrl}/Turnos/resumen-diario`, { params }).pipe(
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
    crear(dto: PgTurnoCreateDto): Observable<PgTurnoResponseDto> {
        return this.http.post<PgTurnoResponseDto>(`${this.baseUrl}/Turnos`, dto).pipe(
            tap(nuevo => this.turnos.update(list => [nuevo, ...list]))
        );
    }

    llamar(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.cambiarEstado(id, 'llamar', dto);
    }

    /**
     * POST /Turnos/llamar-siguiente?salaId=
     * Toma y llama atómicamente el siguiente turno en espera de la sala.
     */
    llamarSiguiente(salaId: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        const params = new HttpParams().set('salaId', salaId.toString());
        return this.http.post<PgTurnoResponseDto>(
            `${this.baseUrl}/Turnos/llamar-siguiente`,
            dto,
            { params }
        ).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => (t.idTurno === actualizado.idTurno ? actualizado : t)));
            })
        );
    }

    iniciarAtencion(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.cambiarEstado(id, 'iniciar-atencion', dto);
    }

    finalizar(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.cambiarEstado(id, 'finalizar', dto);
    }

    marcarNoPresentado(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.cambiarEstado(id, 'no-presentado', dto);
    }

    /**
     * PUT /Turnos/{id}/reasignar
     * Solo administradores. Permite entregar un turno llamado a otro agente.
     */
    reasignar(id: number, funcionarioId: number, detalle?: string | null): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}/reasignar`, {
            funcionarioId,
            detalle: detalle ?? null
        }).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => (t.idTurno === id ? actualizado : t)));
            })
        );
    }

    reasignarAtencion(id: number, dto: PgTurnoReasignarAtencionDto): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(
            `${this.baseUrl}/Turnos/${id}/reasignar-atencion`,
            dto
        ).pipe(
            tap(nuevoTurno => {
                this.turnos.update(list => {
                    if (nuevoTurno.idTurno === id) {
                        return list.map(turno => turno.idTurno === id ? nuevoTurno : turno);
                    }

                    const transferenciaReflejada = list.map(turno =>
                        turno.idTurno === id ? { ...turno, estado: 'Transferido' } : turno
                    );
                    const nuevoTurnoYaExiste = transferenciaReflejada.some(
                        turno => turno.idTurno === nuevoTurno.idTurno
                    );
                    return nuevoTurnoYaExiste
                        ? transferenciaReflejada.map(turno =>
                            turno.idTurno === nuevoTurno.idTurno ? nuevoTurno : turno
                        )
                        : [...transferenciaReflejada, nuevoTurno];
                });
            })
        );
    }

    cancelar(id: number, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.cambiarEstado(id, 'cancelar', dto);
    }

    private cambiarEstado(id: number, accion: string, dto: PgTurnoCambioEstadoDto): Observable<PgTurnoResponseDto> {
        return this.http.put<PgTurnoResponseDto>(`${this.baseUrl}/Turnos/${id}/${accion}`, dto).pipe(
            tap(actualizado => {
                this.turnos.update(list => list.map(t => (t.idTurno === id ? actualizado : t)));
            })
        );
    }
}
