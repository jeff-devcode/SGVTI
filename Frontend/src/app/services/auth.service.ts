import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, of, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import {
    LoginDto,
    AuthResponseDto,
    ChangePasswordDto,
    PgFuncionarioResponseDto,
    RegisterFuncionarioDto
} from '../pages/sgvti/models/sgvti.models';

export type RolUsuario = 'Administrador' | 'Coordinador' | 'Receptor' | 'Funcionario' | string;

// Usuarios demostrativos alineados 1:1 con PgFuncionarioResponseDto del OpenAPI
const FUNCIONARIOS_DEMO: PgFuncionarioResponseDto[] = [
    {
        idFuncionario: 1,
        snacionalidad: 'V',
        ncedulaIdent: 100000001,
        cedulaCompleta: 'V-100000001',
        sprimerNombre: 'Administrador',
        ssegundoNombre: null,
        sprimerApellido: 'General',
        ssegundoApellido: null,
        nombreCompleto: 'Administrador General',
        rolId: 1,
        nombreRol: 'Administrador',
        salaId: null,
        nombreSala: null,
        benabled: true,
        dfechaCreacion: new Date().toISOString()
    },
    {
        idFuncionario: 2,
        snacionalidad: 'V',
        ncedulaIdent: 100000002,
        cedulaCompleta: 'V-100000002',
        sprimerNombre: 'Carlos',
        ssegundoNombre: null,
        sprimerApellido: 'Méndez',
        ssegundoApellido: null,
        nombreCompleto: 'Lic. Carlos Méndez',
        rolId: 2,
        nombreRol: 'Coordinador',
        salaId: null,
        nombreSala: null,
        benabled: true,
        dfechaCreacion: new Date().toISOString()
    },
    {
        idFuncionario: 3,
        snacionalidad: 'V',
        ncedulaIdent: 100000003,
        cedulaCompleta: 'V-100000003',
        sprimerNombre: 'Andrea',
        ssegundoNombre: null,
        sprimerApellido: 'Gutiérrez',
        ssegundoApellido: null,
        nombreCompleto: 'Lic. Andrea Gutiérrez',
        rolId: 3,
        nombreRol: 'Funcionario',
        salaId: 1,
        nombreSala: 'Sala 01 - Asuntos Individuales',
        benabled: true,
        dfechaCreacion: new Date().toISOString()
    },
    {
        idFuncionario: 4,
        snacionalidad: 'V',
        ncedulaIdent: 100000004,
        cedulaCompleta: 'V-100000004',
        sprimerNombre: 'Ana',
        ssegundoNombre: null,
        sprimerApellido: 'Rojas',
        ssegundoApellido: null,
        nombreCompleto: 'T.S.U. Ana Rojas',
        rolId: 4,
        nombreRol: 'Receptor',
        salaId: null,
        nombreSala: 'Recepción Central',
        benabled: true,
        dfechaCreacion: new Date().toISOString()
    }
];

const STORAGE_KEY_TOKEN = 'sgvti_token';
const STORAGE_KEY_SESION = 'sgvti_sesion_actual';
const STORAGE_KEY_CATALOGO = 'sgvti_funcionarios_catalogo';

@Injectable({
    providedIn: 'root'
})
export class AuthService {
    static readonly DEFAULT_RESET_PASSWORD = 'Trabajo*2026';
    private readonly baseUrl = environment.apiUrl;
    private readonly STORAGE_KEY_PASSWORD_CHANGE_REQUIRED = 'sgvti_cambio_contrasena_requerido';

    // Token JWT
    token = signal<string | null>(this.cargarTokenInicial());
    mustChangePassword = signal<boolean>(this.cargarCambioContrasenaRequerido());

    // Funcionario autenticado en sesión actual (PgFuncionarioResponseDto)
    currentUser = signal<PgFuncionarioResponseDto | null>(this.cargarSesionInicial());

    // Catálogo de funcionarios
    funcionarios = signal<PgFuncionarioResponseDto[]>(this.cargarCatalogoInicial());

    // Computed signals
    isAuthenticated = computed(() => !!this.token() && !!this.currentUser());
    userRole = computed(() => this.currentUser()?.nombreRol || (this.currentUser() as any)?.rol || null);
    isAdmin = computed(() => this.userRole()?.toLowerCase() === 'administrador');
    isCoordinador = computed(() => this.userRole()?.toLowerCase() === 'coordinador');
    isReceptor = computed(() => this.userRole()?.toLowerCase() === 'receptor');
    isFuncionario = computed(() => this.userRole()?.trim().toLowerCase().startsWith('funcionario') ?? false);
    assignedSalaId = computed(() => this.currentUser()?.salaId || null);
    assignedSalaNombre = computed(() => this.currentUser()?.nombreSala || null);
    idFuncionario = computed(() => this.currentUser()?.idFuncionario || null);

    // Compatibilidad retroactiva con plantillas existentes
    usuarios = computed(() => this.funcionarios().map(f => ({
        id: f.idFuncionario || 0,
        documento: f.ncedulaIdent ? String(f.ncedulaIdent) : '',
        tipoDocumento: f.snacionalidad || 'V',
        nombres: f.sprimerNombre || '',
        apellidos: f.sprimerApellido || '',
        nombreCompleto: f.nombreCompleto || `${f.sprimerNombre || ''} ${f.sprimerApellido || ''}`.trim(),
        rol: f.nombreRol as any,
        salaId: f.nombreSala || (f.salaId ? `Sala ${f.salaId}` : null),
        activo: f.benabled ?? true
    })));

    constructor(
        private http: HttpClient,
        private router: Router
    ) {}

    private cargarTokenInicial(): string | null {
        if (typeof window !== 'undefined' && window.localStorage) {
            return localStorage.getItem(STORAGE_KEY_TOKEN);
        }
        return null;
    }

    private cargarCambioContrasenaRequerido(): boolean {
        return typeof window !== 'undefined' && window.localStorage
            ? localStorage.getItem(this.STORAGE_KEY_PASSWORD_CHANGE_REQUIRED) === 'true'
            : false;
    }

    private establecerCambioContrasenaRequerido(requerido: boolean): void {
        this.mustChangePassword.set(requerido);
        if (typeof window !== 'undefined' && window.localStorage) {
            if (requerido) {
                localStorage.setItem(this.STORAGE_KEY_PASSWORD_CHANGE_REQUIRED, 'true');
            } else {
                localStorage.removeItem(this.STORAGE_KEY_PASSWORD_CHANGE_REQUIRED);
            }
        }
    }

    private cargarSesionInicial(): PgFuncionarioResponseDto | null {
        if (typeof window !== 'undefined' && window.localStorage) {
            const raw = localStorage.getItem(STORAGE_KEY_SESION);
            if (raw) {
                try {
                    return JSON.parse(raw);
                } catch {
                    // Fallback
                }
            }
        }
        // Por defecto sesión demo inicial como Administrador si aún no se ha cerrado sesión
        return FUNCIONARIOS_DEMO[0];
    }

    private cargarCatalogoInicial(): PgFuncionarioResponseDto[] {
        if (typeof window !== 'undefined' && window.localStorage) {
            const raw = localStorage.getItem(STORAGE_KEY_CATALOGO);
            if (raw) {
                try {
                    return JSON.parse(raw);
                } catch {
                    // Fallback
                }
            }
            localStorage.setItem(STORAGE_KEY_CATALOGO, JSON.stringify(FUNCIONARIOS_DEMO));
        }
        return [...FUNCIONARIOS_DEMO];
    }

    /**
     * Registro de nuevo funcionario en el sistema: POST /Auth/register
     */
    register(dto: RegisterFuncionarioDto): Observable<any> {
        return this.http.post<any>(`${this.baseUrl}/Auth/register`, dto);
    }

    /**
     * Autenticación real contra el backend: POST /Auth/login
     */
    login(dto: LoginDto): Observable<AuthResponseDto> {
        return this.http.post<AuthResponseDto>(`${this.baseUrl}/Auth/login`, dto).pipe(
            tap(res => {
                if (res && res.token) {
                    this.establecerSesion(res.token, res.funcionario || null);
                    this.establecerCambioContrasenaRequerido(dto.password === AuthService.DEFAULT_RESET_PASSWORD);
                }
            })
        );
    }

    /**
     * Obtiene el perfil del funcionario en sesión: GET /Profile/me
     */
    getProfileMe(): Observable<PgFuncionarioResponseDto> {
        return this.http.get<PgFuncionarioResponseDto>(`${this.baseUrl}/Profile/me`).pipe(
            tap(funcionario => {
                this.currentUser.set(funcionario);
                if (typeof window !== 'undefined' && window.localStorage) {
                    localStorage.setItem(STORAGE_KEY_SESION, JSON.stringify(funcionario));
                }
            })
        );
    }

    /**
     * Cambia la contraseña del funcionario autenticado: PUT /Profile/change-password
     */
    changePassword(dto: ChangePasswordDto): Observable<void> {
        return this.http.put<void>(`${this.baseUrl}/Profile/change-password`, dto).pipe(
            tap(() => this.establecerCambioContrasenaRequerido(false))
        );
    }

    /**
     * Establece el token y el perfil de sesión en el almacenamiento local y signals
     */
    establecerSesion(token: string, funcionario: PgFuncionarioResponseDto | null): void {
        this.token.set(token);
        this.currentUser.set(funcionario);

        if (typeof window !== 'undefined' && window.localStorage) {
            localStorage.setItem(STORAGE_KEY_TOKEN, token);
            if (funcionario) {
                localStorage.setItem(STORAGE_KEY_SESION, JSON.stringify(funcionario));
            } else {
                localStorage.removeItem(STORAGE_KEY_SESION);
            }
        }
    }

    /**
     * Cierra la sesión, limpia token y credenciales, y redirige al login
     */
    logout(): void {
        this.token.set(null);
        this.currentUser.set(null);

        if (typeof window !== 'undefined' && window.localStorage) {
            localStorage.removeItem(STORAGE_KEY_TOKEN);
            localStorage.removeItem(STORAGE_KEY_SESION);
        }
        this.establecerCambioContrasenaRequerido(false);

        this.router.navigate(['/sgvti/login']);
    }

    /**
     * Inicia sesión directa con uno de los perfiles para pruebas de interfaz y roles
     */
    loginComoRol(rol: RolUsuario): void {
        const demo = FUNCIONARIOS_DEMO.find(f => f.nombreRol?.toLowerCase() === rol.toLowerCase()) || FUNCIONARIOS_DEMO[0];
        const tokenDemo = `demo-token-${rol.toLowerCase()}-${Date.now()}`;
        this.establecerSesion(tokenDemo, demo);
    }

    /**
     * Inicia sesión como un funcionario específico
     */
    setUsuarioSesion(funcionario: PgFuncionarioResponseDto): void {
        const tokenDemo = this.token() || `demo-token-${Date.now()}`;
        this.establecerSesion(tokenDemo, funcionario);
    }

    // ==========================================
    // 🛡️ REGLAS DE VISIBILIDAD Y PERMISOS POR ROL
    // ==========================================

    canManageUsers(): boolean {
        return this.isAdmin();
    }

    canEditSalas(): boolean {
        return this.isAdmin();
    }

    canCreateSolicitud(): boolean {
        const rol = this.userRole();
        if (!rol) return false;
        const normalizedRole = rol.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        return normalizedRole === 'administrador' || normalizedRole === 'receptor';
    }

    canControlSolicitudes(): boolean {
        return !!this.currentUser();
    }

    canCallTurno(): boolean {
        const rol = this.userRole();
        if (!rol) return false;
        const normalizedRole = rol.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        return normalizedRole.startsWith('funcionario') || normalizedRole === 'administrador';
    }

    canViewAllSalas(): boolean {
        const rol = this.userRole();
        if (!rol) return false;
        return ['administrador', 'coordinador'].includes(rol.toLowerCase());
    }

    // Helper para compatibilidad de vistas
    assignedSala(): string | null {
        return this.assignedSalaNombre() || (this.assignedSalaId() ? `Sala ${this.assignedSalaId()}` : null);
    }
}
