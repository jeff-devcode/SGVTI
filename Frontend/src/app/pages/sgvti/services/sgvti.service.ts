import { Injectable, signal, computed } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { map, catchError, tap } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import {
    ApiResponse,
    VisitanteResponseDto,
    VisitanteCreateDto,
    VisitanteUpdateDto,
    TurnoResponseDto,
    TurnoCreateDto,
    TurnoLlamarDto,
    TurnoPublicoDto,
    ResumenDiarioDto
} from '../models/sgvti.models';

@Injectable({
    providedIn: 'root'
})
export class SgvtiService {
    private readonly baseUrl = environment.apiUrl;

    // Signals para estado reactivo
    turnos = signal<TurnoResponseDto[]>([]);
    visitantes = signal<VisitanteResponseDto[]>([]);
    resumenDiario = signal<ResumenDiarioDto | null>(null);
    pantallaPublica = signal<TurnoPublicoDto[]>([]);
    turnoActualLlamado = signal<TurnoResponseDto | null>(null);
    loading = signal<boolean>(false);

    // Computed signals
    turnosEnEspera = computed(() => this.turnos().filter(t => t.estado === 'EnEspera' || t.estadoDescripcion === 'EnEspera'));
    turnosEnAtencion = computed(() => this.turnos().filter(t => t.estado === 'EnAtencion' || t.estadoDescripcion === 'EnAtencion'));
    turnosAtendidos = computed(() => this.turnos().filter(t => t.estado === 'Atendido' || t.estadoDescripcion === 'Atendido'));

    constructor(private http: HttpClient) {
        // Cargar datos iniciales desde el backend
        this.cargarTodo();
    }

    cargarTodo(): void {
        this.cargarTurnos();
        this.cargarVisitantes();
        this.cargarResumenDiario();
        this.cargarPantallaPublica();
    }

    // ==========================================
    // 👤 VISITANTES (Endpoints /api/Visitantes)
    // ==========================================

    cargarVisitantes(): void {
        this.http.get<ApiResponse<VisitanteResponseDto[]>>(`${this.baseUrl}/Visitantes`)
            .pipe(
                map(res => res.data || []),
                catchError(err => {
                    console.error('Error al cargar visitantes desde el backend:', err);
                    return of([]);
                })
            )
            .subscribe(data => this.visitantes.set(data));
    }

    buscarVisitantePorDocumento(documento: string): Observable<VisitanteResponseDto | null> {
        const docLimpio = encodeURIComponent(documento.trim());
        return this.http.get<ApiResponse<VisitanteResponseDto>>(`${this.baseUrl}/Visitantes/documento/${docLimpio}`)
            .pipe(
                map(res => res.data),
                catchError((err: HttpErrorResponse) => {
                    if (err.status === 404) {
                        return of(null); // No existe en la base de datos
                    }
                    return throwError(() => err);
                })
            );
    }

    crearVisitante(dto: VisitanteCreateDto): Observable<VisitanteResponseDto> {
        return this.http.post<ApiResponse<VisitanteResponseDto>>(`${this.baseUrl}/Visitantes`, dto)
            .pipe(
                map(res => res.data),
                tap(nuevo => {
                    this.visitantes.update(list => [nuevo, ...list]);
                })
            );
    }

    actualizarVisitante(id: number, dto: VisitanteUpdateDto): Observable<VisitanteResponseDto> {
        return this.http.put<ApiResponse<VisitanteResponseDto>>(`${this.baseUrl}/Visitantes/${id}`, dto)
            .pipe(
                map(res => res.data),
                tap(actualizado => {
                    this.visitantes.update(list => list.map(v => v.id === id ? actualizado : v));
                })
            );
    }

    eliminarVisitante(id: number): Observable<boolean> {
        return this.http.delete<ApiResponse<boolean>>(`${this.baseUrl}/Visitantes/${id}`)
            .pipe(
                map(res => res.success),
                tap(ok => {
                    if (ok) {
                        this.visitantes.update(list => list.filter(v => v.id !== id));
                    }
                })
            );
    }

    // ==========================================
    // 🎫 TURNOS (Endpoints /api/Turnos)
    // ==========================================

    cargarTurnos(fecha?: string, sala?: string, estado?: string): void {
        this.loading.set(true);
        let params = new HttpParams();
        if (fecha) params = params.set('fecha', fecha);
        if (sala) params = params.set('sala', sala);
        if (estado) params = params.set('estado', estado);

        this.http.get<ApiResponse<TurnoResponseDto[]>>(`${this.baseUrl}/Turnos`, { params })
            .pipe(
                map(res => res.data || []),
                catchError(err => {
                    console.error('Error al cargar turnos:', err);
                    return of([]);
                })
            )
            .subscribe(data => {
                this.turnos.set(data);
                this.loading.set(false);
            });
    }

    crearTurno(dto: TurnoCreateDto): Observable<TurnoResponseDto> {
        return this.http.post<ApiResponse<TurnoResponseDto>>(`${this.baseUrl}/Turnos`, dto)
            .pipe(
                map(res => res.data),
                tap(nuevoTurno => {
                    this.turnos.update(list => [nuevoTurno, ...list]);
                    this.cargarResumenDiario();
                    this.cargarPantallaPublica();
                    this.cargarVisitantes();
                })
            );
    }

    llamarTurno(id: number, funcionario: string = 'Recepción', observaciones?: string): Observable<TurnoResponseDto> {
        const body: TurnoLlamarDto = { funcionario, observaciones };
        return this.http.put<ApiResponse<TurnoResponseDto>>(`${this.baseUrl}/Turnos/${id}/llamar`, body)
            .pipe(
                map(res => res.data),
                tap(actualizado => {
                    this.turnoActualLlamado.set(actualizado);
                    this.turnos.update(list => list.map(t => t.id === id ? actualizado : t));
                    this.cargarPantallaPublica();
                    this.cargarResumenDiario();
                })
            );
    }

    iniciarAtencion(id: number, funcionario?: string): Observable<TurnoResponseDto> {
        let params = new HttpParams();
        if (funcionario) params = params.set('funcionario', funcionario);

        return this.http.put<ApiResponse<TurnoResponseDto>>(`${this.baseUrl}/Turnos/${id}/iniciar`, {}, { params })
            .pipe(
                map(res => res.data),
                tap(actualizado => {
                    this.turnos.update(list => list.map(t => t.id === id ? actualizado : t));
                    this.cargarPantallaPublica();
                    this.cargarResumenDiario();
                })
            );
    }

    finalizarAtencion(id: number, observaciones?: string): Observable<TurnoResponseDto> {
        let params = new HttpParams();
        if (observaciones) params = params.set('observaciones', observaciones);

        return this.http.put<ApiResponse<TurnoResponseDto>>(`${this.baseUrl}/Turnos/${id}/finalizar`, {}, { params })
            .pipe(
                map(res => res.data),
                tap(actualizado => {
                    this.turnos.update(list => list.map(t => t.id === id ? actualizado : t));
                    if (this.turnoActualLlamado()?.id === id) {
                        this.turnoActualLlamado.set(null);
                    }
                    this.cargarPantallaPublica();
                    this.cargarResumenDiario();
                })
            );
    }

    marcarNoPresentado(id: number): Observable<TurnoResponseDto> {
        return this.http.put<ApiResponse<TurnoResponseDto>>(`${this.baseUrl}/Turnos/${id}/no-presentado`, {})
            .pipe(
                map(res => res.data),
                tap(actualizado => {
                    this.turnos.update(list => list.map(t => t.id === id ? actualizado : t));
                    if (this.turnoActualLlamado()?.id === id) {
                        this.turnoActualLlamado.set(null);
                    }
                    this.cargarPantallaPublica();
                    this.cargarResumenDiario();
                })
            );
    }

    // ==========================================
    // 📊 RESUMEN DIARIO & PANTALLA PÚBLICA
    // ==========================================

    cargarResumenDiario(): void {
        this.http.get<ApiResponse<ResumenDiarioDto>>(`${this.baseUrl}/Turnos/resumen-diario`)
            .pipe(
                map(res => res.data),
                catchError(err => {
                    console.error('Error al cargar resumen diario:', err);
                    return of(null);
                })
            )
            .subscribe(data => {
                if (data) this.resumenDiario.set(data);
            });
    }

    cargarPantallaPublica(): void {
        this.http.get<ApiResponse<TurnoPublicoDto[]>>(`${this.baseUrl}/Turnos/pantalla-publica`)
            .pipe(
                map(res => res.data || []),
                catchError(err => {
                    console.error('Error al cargar pantalla pública:', err);
                    return of([]);
                })
            )
            .subscribe(data => this.pantallaPublica.set(data));
    }
}
