import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
    PgFuncionarioResponseDto,
    PgFuncionarioCreateDto,
    PgFuncionarioUpdateDto,
    ResetPasswordDto,
    ResetPasswordResultDto
} from '../models/funcionario.model';

@Injectable({
    providedIn: 'root'
})
export class FuncionariosService {
    private readonly baseUrl = environment.apiUrl;

    constructor(private http: HttpClient) {}

    /**
     * Normaliza un funcionario recibido del backend asegurando tipos numéricos para IDs
     */
    private normalizarFuncionario(f: PgFuncionarioResponseDto): PgFuncionarioResponseDto {
        if (!f) return f;
        return {
            ...f,
            idFuncionario: f.idFuncionario !== undefined && f.idFuncionario !== null ? Number(f.idFuncionario) : undefined,
            ncedulaIdent: f.ncedulaIdent !== undefined && f.ncedulaIdent !== null ? Number(f.ncedulaIdent) : undefined,
            rolId: f.rolId !== undefined && f.rolId !== null ? Number(f.rolId) : undefined,
            salaId: f.salaId !== undefined && f.salaId !== null ? Number(f.salaId) : null
        };
    }

    /**
     * GET /Funcionarios?soloActivos=
     * Lista los funcionarios registrados en el sistema
     */
    listar(soloActivos: boolean = false): Observable<PgFuncionarioResponseDto[]> {
        const params = new HttpParams().set('soloActivos', soloActivos.toString());
        return this.http.get<PgFuncionarioResponseDto[]>(`${this.baseUrl}/Funcionarios`, { params }).pipe(
            map(list => (list || []).map(f => this.normalizarFuncionario(f))),
            catchError(err => {
                console.error('Error al listar funcionarios:', err);
                return throwError(() => err);
            })
        );
    }

    /**
     * GET /Funcionarios/{id}
     * Obtiene el detalle de un funcionario por su identificador numérico
     */
    obtener(id: number): Observable<PgFuncionarioResponseDto> {
        return this.http.get<PgFuncionarioResponseDto>(`${this.baseUrl}/Funcionarios/${id}`).pipe(
            map(f => this.normalizarFuncionario(f)),
            catchError(err => {
                console.error(`Error al obtener funcionario #${id}:`, err);
                return throwError(() => err);
            })
        );
    }

    /**
     * GET /Funcionarios/cedula/{nacionalidad}/{cedula}
     * Busca un funcionario por nacionalidad (V/E/J) y número de cédula.
     * Si no existe (404), devuelve null en lugar de disparar error.
     */
    buscarPorCedula(nacionalidad: string, cedula: number): Observable<PgFuncionarioResponseDto | null> {
        const nac = (nacionalidad || 'V').toUpperCase();
        return this.http.get<PgFuncionarioResponseDto>(`${this.baseUrl}/Funcionarios/cedula/${nac}/${cedula}`).pipe(
            map(f => this.normalizarFuncionario(f)),
            catchError((err: HttpErrorResponse) => {
                if (err.status === 404) {
                    return of(null);
                }
                return throwError(() => err);
            })
        );
    }

    /**
     * POST /Funcionarios
     * Crea un funcionario directamente
     */
    crear(dto: PgFuncionarioCreateDto): Observable<PgFuncionarioResponseDto> {
        return this.http.post<PgFuncionarioResponseDto>(`${this.baseUrl}/Funcionarios`, dto).pipe(
            map(f => this.normalizarFuncionario(f)),
            catchError(err => throwError(() => err))
        );
    }

    /**
     * PUT /Funcionarios/{id}
     * Actualiza datos de un funcionario (rol, sala, nombres, apellidos, estado habilitado/inhabilitado)
     */
    actualizar(id: number, dto: PgFuncionarioUpdateDto): Observable<PgFuncionarioResponseDto> {
        return this.http.put<PgFuncionarioResponseDto>(`${this.baseUrl}/Funcionarios/${id}`, dto).pipe(
            map(f => this.normalizarFuncionario(f)),
            catchError(err => throwError(() => err))
        );
    }

    /**
     * POST /Funcionarios/{id}/reset-password
     * Restablece la contraseña usando la clave predeterminada cuando el DTO está vacío.
     */
    restablecerContrasena(id: number, dto: ResetPasswordDto = {}): Observable<ResetPasswordResultDto> {
        return this.http.post<ResetPasswordResultDto>(`${this.baseUrl}/Funcionarios/${id}/reset-password`, dto);
    }
}
