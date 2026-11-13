import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
    PgAsignarPreguntasSeguridadDto,
    PgEstadoPreguntasSeguridadDto,
    PgFuncionarioPreguntaSeguridadResponseDto,
    PgPreguntaSeguridadCreateDto,
    PgPreguntaSeguridadResponseDto,
    PgPreguntaSeguridadUpdateDto,
    PgResultadoValidacionRespuestaDto,
    PgToggleEstadoPreguntaResultDto,
    PgValidarRespuestaSeguridadDto
} from '../models/pregunta-seguridad.model';

/**
 * Servicio de acceso a los endpoints de Preguntas de Seguridad.
 *
 * - Catálogo maestro (`/PreguntasSeguridad`): gestión exclusiva de administradores.
 * - Configuración del funcionario (`/Seguridad`): cada usuario autenticado gestiona
 *   su propio lote de preguntas y respuestas (máximo 6).
 *
 * Las respuestas nunca se almacenan ni se leen en el cliente: el backend solo
 * devuelve la descripción de la pregunta configurada.
 */
@Injectable({
    providedIn: 'root'
})
export class PreguntasSeguridadService {
    private readonly baseUrl = environment.apiUrl;

    /** Catálogo maestro de preguntas de seguridad */
    readonly catalogo = signal<PgPreguntaSeguridadResponseDto[]>([]);

    /** Preguntas configuradas por el funcionario autenticado */
    readonly misPreguntas = signal<PgFuncionarioPreguntaSeguridadResponseDto[]>([]);

    /** Estado de cumplimiento de la configuración del funcionario */
    readonly estado = signal<PgEstadoPreguntasSeguridadDto | null>(null);

    constructor(private http: HttpClient) {}

    // =========================================================================
    // Catálogo maestro (/PreguntasSeguridad)
    // =========================================================================

    /**
     * GET /PreguntasSeguridad?soloActivas=
     */
    listarCatalogo(soloActivas = true): Observable<PgPreguntaSeguridadResponseDto[]> {
        const params = new HttpParams().set('soloActivas', soloActivas.toString());
        return this.http.get<PgPreguntaSeguridadResponseDto[]>(`${this.baseUrl}/PreguntasSeguridad`, { params }).pipe(
            map((lista) => (lista || []).map((pregunta) => this.normalizar(pregunta))),
            tap((lista) => this.catalogo.set(lista)),
            catchError((err) => {
                console.error('Error al listar el catálogo de preguntas de seguridad:', err);
                return throwError(() => err);
            })
        );
    }

    /**
     * GET /PreguntasSeguridad/{id}
     */
    obtenerPregunta(id: number): Observable<PgPreguntaSeguridadResponseDto> {
        return this.http.get<PgPreguntaSeguridadResponseDto>(`${this.baseUrl}/PreguntasSeguridad/${id}`).pipe(
            map((pregunta) => this.normalizar(pregunta)),
            catchError((err) => {
                console.error(`Error al obtener la pregunta de seguridad #${id}:`, err);
                return throwError(() => err);
            })
        );
    }

    /**
     * POST /PreguntasSeguridad (solo Administrador)
     */
    crearPregunta(dto: PgPreguntaSeguridadCreateDto): Observable<PgPreguntaSeguridadResponseDto> {
        return this.http.post<PgPreguntaSeguridadResponseDto>(`${this.baseUrl}/PreguntasSeguridad`, dto).pipe(
            map((pregunta) => this.normalizar(pregunta)),
            tap((nueva) => this.catalogo.update((lista) => [...lista, nueva]))
        );
    }

    /**
     * PUT /PreguntasSeguridad/{id} (solo Administrador)
     */
    actualizarPregunta(id: number, dto: PgPreguntaSeguridadUpdateDto): Observable<PgPreguntaSeguridadResponseDto> {
        return this.http.put<PgPreguntaSeguridadResponseDto>(`${this.baseUrl}/PreguntasSeguridad/${id}`, dto).pipe(
            map((pregunta) => this.normalizar(pregunta)),
            tap((actualizada) => this.catalogo.update((lista) => lista.map((pregunta) => (pregunta.idPreguntaSeg === id ? actualizada : pregunta))))
        );
    }

    /**
     * PATCH /PreguntasSeguridad/{id}/estado?benabled=
     */
    cambiarEstadoPregunta(id: number, benabled: boolean): Observable<PgToggleEstadoPreguntaResultDto> {
        const params = new HttpParams().set('benabled', benabled.toString());
        return this.http
            .patch<PgToggleEstadoPreguntaResultDto>(`${this.baseUrl}/PreguntasSeguridad/${id}/estado`, null, { params })
            .pipe(tap(() => this.catalogo.update((lista) => lista.map((pregunta) => (pregunta.idPreguntaSeg === id ? { ...pregunta, benabled } : pregunta)))));
    }

    /**
     * DELETE /PreguntasSeguridad/{id} (soft-delete: deshabilita la pregunta)
     */
    desactivarPregunta(id: number): Observable<PgToggleEstadoPreguntaResultDto> {
        return this.http
            .delete<PgToggleEstadoPreguntaResultDto>(`${this.baseUrl}/PreguntasSeguridad/${id}`)
            .pipe(tap(() => this.catalogo.update((lista) => lista.map((pregunta) => (pregunta.idPreguntaSeg === id ? { ...pregunta, benabled: false } : pregunta)))));
    }

    // =========================================================================
    // Configuración del funcionario (/Seguridad)
    // =========================================================================

    /**
     * GET /Seguridad/estado
     */
    obtenerEstado(): Observable<PgEstadoPreguntasSeguridadDto> {
        return this.http.get<PgEstadoPreguntasSeguridadDto>(`${this.baseUrl}/Seguridad/estado`).pipe(
            tap((estado) => this.estado.set(estado)),
            catchError((err) => {
                console.error('Error al consultar el estado de preguntas de seguridad:', err);
                return throwError(() => err);
            })
        );
    }

    /**
     * GET /Seguridad/mis-preguntas
     */
    obtenerMisPreguntas(): Observable<PgFuncionarioPreguntaSeguridadResponseDto[]> {
        return this.http.get<PgFuncionarioPreguntaSeguridadResponseDto[]>(`${this.baseUrl}/Seguridad/mis-preguntas`).pipe(
            map((lista) => lista || []),
            tap((lista) => this.misPreguntas.set(lista)),
            catchError((err) => {
                console.error('Error al listar las preguntas de seguridad del funcionario:', err);
                return throwError(() => err);
            })
        );
    }

    /**
     * POST /Seguridad/mis-preguntas
     * Reemplaza atómicamente el lote de preguntas configuradas del funcionario.
     */
    asignarMisPreguntas(dto: PgAsignarPreguntasSeguridadDto): Observable<PgEstadoPreguntasSeguridadDto> {
        return this.http.post<PgEstadoPreguntasSeguridadDto>(`${this.baseUrl}/Seguridad/mis-preguntas`, dto).pipe(tap((estado) => this.estado.set(estado)));
    }

    /**
     * POST /Seguridad/validar-respuesta
     */
    validarRespuesta(dto: PgValidarRespuestaSeguridadDto): Observable<PgResultadoValidacionRespuestaDto> {
        return this.http.post<PgResultadoValidacionRespuestaDto>(`${this.baseUrl}/Seguridad/validar-respuesta`, dto);
    }

    /**
     * Limpia el estado en memoria (se invoca al cerrar sesión).
     */
    limpiarEstado(): void {
        this.catalogo.set([]);
        this.misPreguntas.set([]);
        this.estado.set(null);
    }

    private normalizar(pregunta: PgPreguntaSeguridadResponseDto): PgPreguntaSeguridadResponseDto {
        return {
            ...pregunta,
            idPreguntaSeg: Number(pregunta.idPreguntaSeg)
        };
    }
}
