/**
 * Modelos y DTOs para la entidad Turno
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */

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
    tipoAtencionId?: number;
    nombreTipoAtencion?: string;
    visitaId?: number;
    nombreVisitante?: string;
    documentoVisitante?: string;
    funcionarioId?: number;
    nombreFuncionario?: string;
    saliasFuncionario?: string | null;
    smotivoCammbio?: string | null;
    cantidadLlamados?: number;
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

export interface PgTurnoReasignarAtencionDto {
    salaId: number;
    tipoAtencionId: number;
    prioritario: boolean;
}

export interface PgTurnoPublicoDto {
    idTurno?: number;
    salaId?: number;
    nnumero?: number;
    scodigo?: string;
    nombreSala?: string;
    estado?: string | null;
    sprioridad?: string;
    nombreVisitante?: string;
    documentoVisitante?: string;
    saliasFuncionario?: string | null;
    dfechaCreadoEn?: string;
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

export type EstadoTurnoStr = 'EnEspera' | 'Llamado' | 'EnAtencion' | 'Atendido' | 'NoPresentado' | 'Cancelado' | 'Transferido';
