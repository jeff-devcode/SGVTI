/**
 * Modelos y DTOs para la entidad Funcionario
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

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
    saliasFuncionario?: string | null;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface RegisterFuncionarioDto {
    snacionalidad: string;
    ncedulaIdent: number;
    sprimerNombre: string;
    ssegundoNombre?: string | null;
    sprimerApellido: string;
    ssegundoApellido?: string | null;
    password: string;
    confirmPassword: string;
    rolId: number;
    salaId?: number | null;
    saliasFuncionario?: string;
}

export interface PgFuncionarioUpdateDto {
    sprimerNombre?: string;
    ssegundoNombre?: string | null;
    sprimerApellido?: string;
    ssegundoApellido?: string | null;
    rolId?: number | null;
    salaId?: number | null;
    benabled?: boolean;
    saliasFuncionario?: string | null;
}

export interface ResetPasswordDto {
    newPassword?: string | null;
}

export interface ResetPasswordResultDto {
    success?: boolean;
    mensaje?: string;
    idFuncionario?: number | string;
    cedulaCompleta?: string;
    nombreCompleto?: string;
}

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
    saliasFuncionario?: string | null;
}
