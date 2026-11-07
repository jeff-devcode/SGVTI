import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { PgSalaResponseDto } from '../models/sala.model';

@Injectable({
    providedIn: 'root'
})
export class SalasService {
    private readonly baseUrl = environment.apiUrl;

    constructor(private http: HttpClient) {}

    /**
     * GET /Salas?soloActivas=
     * Lista las salas de atención registradas
     */
    listar(soloActivas: boolean = true): Observable<PgSalaResponseDto[]> {
        const params = new HttpParams().set('soloActivas', soloActivas.toString());
        return this.http.get<PgSalaResponseDto[]>(`${this.baseUrl}/Salas`, { params }).pipe(
            map(salas => (salas || []).map(s => ({
                ...s,
                idSala: s.idSala !== undefined && s.idSala !== null ? Number(s.idSala) : undefined
            }))),
            catchError(err => {
                console.error('Error al listar salas:', err);
                return throwError(() => err);
            })
        );
    }
}

