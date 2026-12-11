import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
    PgSalaCreateDto,
    PgSalaResponseDto,
    PgSalaUpdateDto
} from '../models/sala.model';

@Injectable({
    providedIn: 'root'
})
export class SalasService {
    private readonly baseUrl = environment.apiUrl;

    readonly salas = signal<PgSalaResponseDto[]>([]);

    constructor(private http: HttpClient) {}

    /**
     * GET /Salas?soloActivas=
     */
    listar(soloActivas = true): Observable<PgSalaResponseDto[]> {
        const params = new HttpParams().set('soloActivas', soloActivas.toString());
        return this.http.get<PgSalaResponseDto[]>(`${this.baseUrl}/Salas`, { params }).pipe(
            map(salas => (salas || []).map(s => this.normalizar(s))),
            tap(salas => this.salas.set(salas)),
            catchError(err => {
                console.error('Error al listar salas:', err);
                return throwError(() => err);
            })
        );
    }

    crear(dto: PgSalaCreateDto): Observable<PgSalaResponseDto> {
        return this.http.post<PgSalaResponseDto>(`${this.baseUrl}/Salas`, dto).pipe(
            map(s => this.normalizar(s)),
            tap(nueva => this.salas.update(list => [...list, nueva]))
        );
    }

    actualizar(id: number, dto: PgSalaUpdateDto): Observable<PgSalaResponseDto> {
        return this.http.put<PgSalaResponseDto>(`${this.baseUrl}/Salas/${id}`, dto).pipe(
            map(s => this.normalizar(s)),
            tap(actualizada => this.salas.update(list => list.map(s => (s.idSala === id ? actualizada : s))))
        );
    }

    desactivar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.baseUrl}/Salas/${id}`).pipe(
            tap(() => this.salas.update(list =>
                list.map(s => (s.idSala === id ? { ...s, benabled: false } : s))
            ))
        );
    }

    private normalizar(sala: PgSalaResponseDto): PgSalaResponseDto {
        return {
            ...sala,
            idSala: sala.idSala !== undefined && sala.idSala !== null ? Number(sala.idSala) : undefined
        };
    }
}
