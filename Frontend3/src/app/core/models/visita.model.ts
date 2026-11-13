/**
 * Modelos y DTOs para la entidad Visita
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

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
