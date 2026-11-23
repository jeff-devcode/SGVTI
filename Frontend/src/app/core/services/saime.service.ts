import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { SaimePersonaDto } from '../models/saime.model';

@Injectable({
    providedIn: 'root'
})
export class SaimeService {
    private readonly baseUrl = environment.apiUrl;

    constructor(private http: HttpClient) {}

    buscarPorCedula(letra: string, numcedula: number): Observable<SaimePersonaDto | null> {
        const params = new HttpParams()
            .set('letra', letra.toUpperCase())
            .set('numcedula', numcedula);

        return this.http.get<SaimePersonaDto>(`${this.baseUrl}/Saime/buscar`, { params }).pipe(
            catchError((error: HttpErrorResponse) => {
                if (error.status === 404) {
                    return of(null);
                }
                return throwError(() => error);
            })
        );
    }
}
