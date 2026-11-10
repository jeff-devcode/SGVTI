import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
    PgVisitanteCreateDto,
    PgVisitanteResponseDto,
    PgVisitanteUpdateDto
} from '../models/visitante.model';
import { PgVisitaCreateDto, PgVisitaResponseDto } from '../models/visita.model';

/**
 * Acceso a datos del dominio de Visitantes y Visitas.
 */
@Injectable({
    providedIn: 'root'
})
export class VisitantesService {
    private readonly baseUrl = environment.apiUrl;

    readonly visitantes = signal<PgVisitanteResponseDto[]>([]);

    constructor(private http: HttpClient) {}

    /**
     * GET /Visitantes?busqueda=
     */
    listar(busqueda?: string): Observable<PgVisitanteResponseDto[]> {
        let params = new HttpParams();
        if (busqueda) params = params.set('busqueda', busqueda);
        return this.http.get<PgVisitanteResponseDto[]>(`${this.baseUrl}/Visitantes`, { params }).pipe(
            tap(data => this.visitantes.set(data || [])),
            catchError(err => {
                console.error('Error al cargar visitantes:', err);
                return of([]);
            })
        );
    }

    /**
     * GET /Visitantes/cedula/{nacionalidad}/{cedula}
     * Devuelve null cuando el visitante no existe (404).
     */
    buscarPorCedula(nacionalidad: string, cedula: number): Observable<PgVisitanteResponseDto | null> {
        return this.http
            .get<PgVisitanteResponseDto>(`${this.baseUrl}/Visitantes/cedula/${nacionalidad}/${cedula}`)
            .pipe(
                catchError((err: HttpErrorResponse) => {
                    if (err.status === 404) {
                        return of(null);
                    }
                    return throwError(() => err);
                })
            );
    }

    crear(dto: PgVisitanteCreateDto): Observable<PgVisitanteResponseDto> {
        return this.http.post<PgVisitanteResponseDto>(`${this.baseUrl}/Visitantes`, dto).pipe(
            tap(nuevo => this.visitantes.update(list => [nuevo, ...list]))
        );
    }

    actualizar(id: number, dto: PgVisitanteUpdateDto): Observable<PgVisitanteResponseDto> {
        return this.http.put<PgVisitanteResponseDto>(`${this.baseUrl}/Visitantes/${id}`, dto).pipe(
            tap(actualizado =>
                this.visitantes.update(list => list.map(v => (v.idVisitante === id ? actualizado : v)))
            )
        );
    }

    // ==========================================
    // Visitas
    // ==========================================

    crearVisita(dto: PgVisitaCreateDto): Observable<PgVisitaResponseDto> {
        return this.http.post<PgVisitaResponseDto>(`${this.baseUrl}/Visitas`, dto);
    }

    obtenerVisita(id: number): Observable<PgVisitaResponseDto> {
        return this.http.get<PgVisitaResponseDto>(`${this.baseUrl}/Visitas/${id}`);
    }

    listarVisitasPorVisitante(visitanteId: number): Observable<PgVisitaResponseDto[]> {
        return this.http.get<PgVisitaResponseDto[]>(`${this.baseUrl}/Visitas/visitante/${visitanteId}`);
    }
}
