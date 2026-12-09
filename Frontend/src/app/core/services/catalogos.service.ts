import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
    PgTipoAtencionCreateDto,
    PgTipoAtencionResponseDto,
    PgTipoAtencionUpdateDto
} from '../models/tipo-atencion.model';
import { PgEstadoTurnoResponseDto } from '../models/estado-turno.model';

/**
 * Catálogos de apoyo: tipos de atención y estados de turno.
 */
@Injectable({
    providedIn: 'root'
})
export class CatalogosService {
    private readonly baseUrl = environment.apiUrl;

    readonly tiposAtencion = signal<PgTipoAtencionResponseDto[]>([]);

    constructor(private http: HttpClient) {}

    /**
     * GET /TiposAtencion?soloActivos=
     */
    listarTiposAtencion(soloActivos = true): Observable<PgTipoAtencionResponseDto[]> {
        const params = new HttpParams().set('soloActivos', soloActivos.toString());
        return this.http.get<PgTipoAtencionResponseDto[]>(`${this.baseUrl}/TiposAtencion`, { params }).pipe(
            tap(data => this.tiposAtencion.set(data || [])),
            catchError(err => {
                console.error('Error al cargar tipos de atención:', err);
                return throwError(() => err);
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
            tap(actualizado =>
                this.tiposAtencion.update(list => list.map(t => (t.idTipoAtencion === id ? actualizado : t)))
            )
        );
    }

    /**
     * GET /EstadosTurno
     */
    listarEstadosTurno(): Observable<PgEstadoTurnoResponseDto[]> {
        return this.http.get<PgEstadoTurnoResponseDto[]>(`${this.baseUrl}/EstadosTurno`).pipe(
            catchError(err => {
                console.error('Error al cargar estados de turno:', err);
                return of([]);
            })
        );
    }
}
