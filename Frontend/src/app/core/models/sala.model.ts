/**
 * Modelos y DTOs para la entidad Sala
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

export interface PgSalaResponseDto {
    idSala?: number;
    snombre?: string;
    sdescripcion?: string | null;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface PgSalaCreateDto {
    snombre?: string;
    sdescripcion?: string | null;
}

export interface PgSalaUpdateDto {
    snombre?: string;
    sdescripcion?: string | null;
    benabled?: boolean;
}

