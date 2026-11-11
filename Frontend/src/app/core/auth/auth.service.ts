import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponseDto, ChangePasswordDto, LoginDto } from '../models/auth.model';
import { PgFuncionarioResponseDto, RegisterFuncionarioDto } from '../models/funcionario.model';

export type RolUsuario = 'Administrador' | 'Coordinador' | 'Receptor' | 'Funcionario' | string;

const STORAGE_KEY_TOKEN = 'sgvti_token';
const STORAGE_KEY_SESION = 'sgvti_sesion_actual';
const STORAGE_KEY_PASSWORD_CHANGE_REQUIRED = 'sgvti_cambio_contrasena_requerido';
const STORAGE_KEY_SECURITY_QUESTIONS_REQUIRED = 'sgvti_preguntas_seguridad_requeridas';

/**
 * Estado de autenticación de la aplicación.
 * No contiene datos de demostración: la sesión solo existe si el backend
 * entregó un token válido.
 */
@Injectable({
    providedIn: 'root'
})
export class AuthService {
    static readonly DEFAULT_RESET_PASSWORD = 'Trabajo*2026';

    private readonly baseUrl = environment.apiUrl;

    readonly token = signal<string | null>(this.cargarTokenInicial());
    readonly currentUser = signal<PgFuncionarioResponseDto | null>(this.cargarSesionInicial());
    readonly mustChangePassword = signal<boolean>(this.cargarCambioContrasenaRequerido());
    readonly mustConfigureSecurityQuestions = signal<boolean>(this.cargarPreguntasSeguridadRequeridas());

    readonly isAuthenticated = computed(() => !!this.token() && !!this.currentUser());
    readonly userRole = computed(() => this.currentUser()?.nombreRol || null);
    readonly isAdmin = computed(() => this.normalizarRol(this.userRole()) === 'administrador');
    readonly isCoordinador = computed(() => this.normalizarRol(this.userRole()) === 'coordinador');
    readonly isReceptor = computed(() => this.normalizarRol(this.userRole()) === 'receptor');
    readonly isFuncionario = computed(() => this.normalizarRol(this.userRole()) === 'funcionario');
    readonly assignedSalaId = computed(() => this.currentUser()?.salaId || null);
    readonly assignedSalaNombre = computed(() => this.currentUser()?.nombreSala || null);
    readonly idFuncionario = computed(() => this.currentUser()?.idFuncionario || null);

    constructor(
        private http: HttpClient,
        private router: Router
    ) {}

    /**
     * POST /Auth/register
     */
    register(dto: RegisterFuncionarioDto): Observable<PgFuncionarioResponseDto> {
        return this.http.post<PgFuncionarioResponseDto>(`${this.baseUrl}/Auth/register`, dto);
    }

    /**
     * POST /Auth/login
     */
    login(dto: LoginDto): Observable<AuthResponseDto> {
        return this.http.post<AuthResponseDto>(`${this.baseUrl}/Auth/login`, dto).pipe(
            tap(res => {
                if (res?.token) {
                    this.establecerSesion(res.token, res.funcionario || null);
                    this.establecerCambioContrasenaRequerido(
                        dto.password === AuthService.DEFAULT_RESET_PASSWORD
                    );
                    this.establecerPreguntasSeguridadRequeridas(!!res.requiereConfigurarPreguntasSeguridad);
                }
            })
        );
    }

    /**
     * GET /Profile/me
     */
    getProfileMe(): Observable<PgFuncionarioResponseDto> {
        return this.http.get<PgFuncionarioResponseDto>(`${this.baseUrl}/Profile/me`).pipe(
            tap(funcionario => {
                this.currentUser.set(funcionario);
                this.guardarSesion(funcionario);
            })
        );
    }

    /**
     * PUT /Profile/change-password
     */
    changePassword(dto: ChangePasswordDto): Observable<void> {
        return this.http.put<void>(`${this.baseUrl}/Profile/change-password`, dto).pipe(
            tap(() => this.establecerCambioContrasenaRequerido(false))
        );
    }

    /**
     * Marca que el funcionario debe configurar sus preguntas de seguridad.
     * Lo invoca el interceptor cuando el backend bloquea una operación
     * con el código PREGUNTAS_SEGURIDAD_REQUERIDAS.
     */
    marcarPreguntasSeguridadPendientes(): void {
        this.establecerPreguntasSeguridadRequeridas(true);
    }

    /**
     * Marca la configuración de preguntas de seguridad como completada.
     */
    marcarPreguntasSeguridadConfiguradas(): void {
        this.establecerPreguntasSeguridadRequeridas(false);
    }

    establecerSesion(token: string, funcionario: PgFuncionarioResponseDto | null): void {
        this.token.set(token);
        this.currentUser.set(funcionario);

        if (this.tieneStorage()) {
            localStorage.setItem(STORAGE_KEY_TOKEN, token);
            if (funcionario) {
                localStorage.setItem(STORAGE_KEY_SESION, JSON.stringify(funcionario));
            } else {
                localStorage.removeItem(STORAGE_KEY_SESION);
            }
        }
    }

    /**
     * Limpia el estado en memoria y en localStorage sin navegar.
     * Útil para el interceptor cuando el backend responde 401.
     */
    clearSession(): void {
        this.token.set(null);
        this.currentUser.set(null);
        this.establecerCambioContrasenaRequerido(false);
        this.establecerPreguntasSeguridadRequeridas(false);

        if (this.tieneStorage()) {
            localStorage.removeItem(STORAGE_KEY_TOKEN);
            localStorage.removeItem(STORAGE_KEY_SESION);
        }
    }

    logout(): void {
        this.clearSession();
        this.router.navigate(['/sgvti/login']);
    }

    private cargarTokenInicial(): string | null {
        return this.tieneStorage() ? localStorage.getItem(STORAGE_KEY_TOKEN) : null;
    }

    private cargarSesionInicial(): PgFuncionarioResponseDto | null {
        if (!this.tieneStorage()) return null;

        const raw = localStorage.getItem(STORAGE_KEY_SESION);
        if (!raw) return null;

        try {
            return JSON.parse(raw) as PgFuncionarioResponseDto;
        } catch {
            localStorage.removeItem(STORAGE_KEY_SESION);
            return null;
        }
    }

    private cargarCambioContrasenaRequerido(): boolean {
        return this.tieneStorage()
            ? localStorage.getItem(STORAGE_KEY_PASSWORD_CHANGE_REQUIRED) === 'true'
            : false;
    }

    private establecerCambioContrasenaRequerido(requerido: boolean): void {
        this.mustChangePassword.set(requerido);

        if (!this.tieneStorage()) return;

        if (requerido) {
            localStorage.setItem(STORAGE_KEY_PASSWORD_CHANGE_REQUIRED, 'true');
        } else {
            localStorage.removeItem(STORAGE_KEY_PASSWORD_CHANGE_REQUIRED);
        }
    }

    private cargarPreguntasSeguridadRequeridas(): boolean {
        return this.tieneStorage()
            ? localStorage.getItem(STORAGE_KEY_SECURITY_QUESTIONS_REQUIRED) === 'true'
            : false;
    }

    private establecerPreguntasSeguridadRequeridas(requerido: boolean): void {
        this.mustConfigureSecurityQuestions.set(requerido);

        if (!this.tieneStorage()) return;

        if (requerido) {
            localStorage.setItem(STORAGE_KEY_SECURITY_QUESTIONS_REQUIRED, 'true');
        } else {
            localStorage.removeItem(STORAGE_KEY_SECURITY_QUESTIONS_REQUIRED);
        }
    }

    private guardarSesion(funcionario: PgFuncionarioResponseDto): void {
        if (this.tieneStorage()) {
            localStorage.setItem(STORAGE_KEY_SESION, JSON.stringify(funcionario));
        }
    }

    private tieneStorage(): boolean {
        return typeof window !== 'undefined' && !!window.localStorage;
    }

    private normalizarRol(rol: string | null | undefined): string {
        return (rol || '')
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }
}
