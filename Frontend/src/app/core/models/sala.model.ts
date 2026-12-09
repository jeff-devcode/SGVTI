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
    motivos?: PgSalaMotivoDto[];
}

export interface PgSalaMotivoDto {
    idTipoAtencion?: number;
    snombre?: string;
    benabled?: boolean;
}

export interface PgSalaCreateDto {
    snombre?: string;
    sdescripcion?: string | null;
    motivoIds?: number[];
}

export interface PgSalaUpdateDto {
    snombre?: string;
    sdescripcion?: string | null;
    benabled?: boolean;
    motivoIds?: number[];
}

