/**
 * Modelos y DTOs oficiales de la API SGVTI (OpenAPI 3.1.0 / 3.1.1)
 * Base URL: http://172.17.1.83/sgvti/api
 */

// ==========================================
// 🚨 ProblemDetails (Manejo de Errores RFC 7807)
// ==========================================
export interface ProblemDetails {
    type?: string | null;
    title?: string | null;
    status?: number | string | null;
    detail?: string | null;
    instance?: string | null;
}

// ==========================================
// 🔐 Auth & Profile DTOs
// ==========================================
export interface LoginDto {
    snacionalidad?: string; // 'V', 'E' o 'J' (por defecto 'V')
    ncedulaIdent: number;   // 1 a 999999999 (1..9 dígitos)
    password: string;
}

export interface AuthResponseDto {
    success?: boolean;
    mensaje?: string;
    token?: string;
    tokenType?: string;
    expiresInSeconds?: number | string;
    funcionario?: PgFuncionarioResponseDto;
}

export interface RegisterFuncionarioDto {
    snacionalidad: string;  // Pattern ^[VEJvej]$
    ncedulaIdent: number;   // 1..999999999
    sprimerNombre: string;
    ssegundoNombre?: string | null;
    sprimerApellido: string;
    ssegundoApellido?: string | null;
    password: string;
    confirmPassword: string;
    rolId: number;
    salaId?: number | null;
}

export interface ChangePasswordDto {
    funcionarioId?: number | string | null;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
}

// ==========================================
// 🏛️ Funcionarios
// ==========================================
export interface PgFuncionarioCreateDto {
    snacionalidad?: string;
    ncedulaIdent?: number;
    sprimerNombre?: string;
    ssegundoNombre?: string | null;
    sprimerApellido?: string;
    ssegundoApellido?: string | null;
    spasswordHash?: string;
    rolId?: number;
    salaId?: number;
}

export interface PgFuncionarioResponseDto {
    idFuncionario?: number;
    snacionalidad?: string;
    ncedulaIdent?: number;
    cedulaCompleta?: string;
    sprimerNombre?: string;
    ssegundoNombre?: string | null;
    sprimerApellido?: string;
    ssegundoApellido?: string | null;
    nombreCompleto?: string;
    rolId?: number;
    nombreRol?: string;
    salaId?: number | null;
    nombreSala?: string | null;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface PgFuncionarioUpdateDto {
    sprimerNombre?: string;
    ssegundoNombre?: string | null;
    sprimerApellido?: string;
    ssegundoApellido?: string | null;
    rolId?: number | null;
    salaId?: number | null;
    benabled?: boolean;
}

// ==========================================
// 👤 Visitantes
// ==========================================
export interface PgVisitanteCreateDto {
    snacionalidad?: string;
    ncedulaIdent?: number;
    sprimerNombre?: string;
    ssegundoNombre?: string | null;
    sprimerApellido?: string;
    ssegundoApellido?: string | null;
    nnumeroTelfmovil?: number | string | null;
}

export interface PgVisitanteResponseDto {
    idVisitante?: number;
    snacionalidad?: string;
    ncedulaIdent?: number;
    documento?: string;
    sprimerNombre?: string;
    ssegundoNombre?: string | null;
    sprimerApellido?: string;
    ssegundoApellido?: string | null;
    nombreCompleto?: string;
    nnumeroTelfmovil?: number | string | null;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface PgVisitanteUpdateDto {
    sprimerNombre?: string;
    ssegundoNombre?: string | null;
    sprimerApellido?: string;
    ssegundoApellido?: string | null;
    nnumeroTelfmovil?: number | string | null;
    benabled?: boolean;
}

// ==========================================
// 📋 Visitas
// ==========================================
export interface PgVisitaCreateDto {
    visitanteId?: number;
    tipoAtencionId?: number;
    receptorId?: number;
    sobservacion?: string | null;
    bingresoEquipo?: boolean;
    sserialEquipo?: string | null;
}

export interface PgVisitaResponseDto {
    idVisita?: number;
    visitanteId?: number;
    nombreVisitante?: string;
    documentoVisitante?: string;
    tipoAtencionId?: number;
    nombreTipoAtencion?: string;
    receptorId?: number;
    nombreReceptor?: string;
    dfechaIngreso?: string;
    sobservacion?: string | null;
    bingresoEquipo?: boolean;
    sserialEquipo?: string | null;
    dfechaCreacion?: string;
}

// ==========================================
// 🎫 Turnos
// ==========================================
export interface PgTurnoCreateDto {
    visitaId?: number;
    salaId?: number;
    sprioridad?: string;
    funcionarioId?: number;
}

export interface PgTurnoResponseDto {
    idTurno?: number;
    scodigo?: string;
    nnumero?: number;
    estado?: string | null;
    sprioridad?: string;
    salaId?: number;
    nombreSala?: string;
    visitaId?: number;
    nombreVisitante?: string;
    documentoVisitante?: string;
    funcionarioId?: number;
    nombreFuncionario?: string;
    smotivoCammbio?: string | null;
    dfechaCreadoEn?: string;
    dfechaLlamadoEn?: string;
    dfechaInicioAtencionEn?: string;
    dfechaFinalizadoEn?: string;
    dfechaCreacion?: string;
}

export interface PgTurnoCambioEstadoDto {
    funcionarioId?: number;
    detalle?: string | null;
    motivo?: string | null;
}

export interface PgTurnoPublicoDto {
    scodigo?: string;
    nombreSala?: string;
    estado?: string | null;
    sprioridad?: string;
    nombreVisitante?: string;
    dfechaLlamadoEn?: string;
}

export interface PgResumenDiarioDto {
    fecha?: string;
    totalTurnos?: number;
    enEspera?: number;
    llamados?: number;
    enAtencion?: number;
    atendidos?: number;
    noPresentados?: number;
    cancelados?: number;
    transferidos?: number;
    turnosPorSala?: { [key: string]: number };
}

// ==========================================
// 🏢 Salas
// ==========================================
export interface PgSalaCreateDto {
    snombre?: string;
    sdescripcion?: string | null;
}

export interface PgSalaResponseDto {
    idSala?: number;
    snombre?: string;
    sdescripcion?: string | null;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface PgSalaUpdateDto {
    snombre?: string;
    sdescripcion?: string | null;
    benabled?: boolean;
}

// ==========================================
// 👥 Roles
// ==========================================
export interface PgRolCreateDto {
    sdescripcion?: string;
}

export interface PgRolResponseDto {
    idRol?: number;
    sdescripcion?: string;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface PgRolUpdateDto {
    sdescripcion?: string;
    benabled?: boolean;
}

// ==========================================
// 🏷️ Tipos de Atención
// ==========================================
export interface PgTipoAtencionCreateDto {
    snombre?: string;
    sdescripcion?: string | null;
    salaId?: number | null;
}

export interface PgTipoAtencionResponseDto {
    idTipoAtencion?: number;
    snombre?: string;
    sdescripcion?: string | null;
    benabled?: boolean;
    salaId?: number | null;
    nombreSala?: string | null;
    dfechaCreacion?: string;
}

export interface PgTipoAtencionUpdateDto {
    snombre?: string;
    sdescripcion?: string | null;
    benabled?: boolean;
    salaId?: number | null;
}

// ==========================================
// 🔄 Estados de Turno
// ==========================================
export interface PgEstadoTurnoCreateDto {
    snombre?: string;
    sdescripcion?: string;
}

export interface PgEstadoTurnoResponseDto {
    idEstadoTurno?: number;
    snombre?: string;
    sdescripcion?: string;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface PgEstadoTurnoUpdateDto {
    snombre?: string;
    sdescripcion?: string;
    benabled?: boolean;
}

// ==========================================
// 🔁 Compatibilidad retroactiva durante refactorización
// ==========================================
export type EstadoTurnoStr = 'EnEspera' | 'Llamado' | 'EnAtencion' | 'Atendido' | 'NoPresentado' | 'Cancelado';

// Alias para facilitar la transición progresiva
export type VisitanteResponseDto = PgVisitanteResponseDto;
export type VisitanteCreateDto = PgVisitanteCreateDto;
export type VisitanteUpdateDto = PgVisitanteUpdateDto;
export type TurnoResponseDto = PgTurnoResponseDto;
export type TurnoCreateDto = PgTurnoCreateDto;
export type TurnoPublicoDto = PgTurnoPublicoDto;
export type ResumenDiarioDto = PgResumenDiarioDto;
