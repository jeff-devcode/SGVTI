/**
 * Modelos y DTOs para la entidad Tipo de Atención
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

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
