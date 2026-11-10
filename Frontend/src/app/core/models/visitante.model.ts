/**
 * Modelos y DTOs para la entidad Visitante
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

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
