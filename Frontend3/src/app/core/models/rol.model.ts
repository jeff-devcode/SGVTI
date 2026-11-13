/**
 * Modelos y DTOs para la entidad Rol
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

export interface PgRolResponseDto {
    idRol?: number;
    sdescripcion?: string;
    benabled?: boolean;
    dfechaCreacion?: string;
}

export interface PgRolCreateDto {
    sdescripcion?: string;
}

export interface PgRolUpdateDto {
    sdescripcion?: string;
    benabled?: boolean;
}

