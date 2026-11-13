/**
 * Modelos y DTOs para la entidad Estado de Turno
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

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
