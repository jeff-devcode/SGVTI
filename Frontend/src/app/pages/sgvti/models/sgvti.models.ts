// Envoltorio estándar de respuesta de la API SGVTI (.NET)
export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
    errors?: string[] | null;
}

// Estados del turno según la API
export type EstadoTurnoStr = 'EnEspera' | 'Llamado' | 'EnAtencion' | 'Atendido' | 'NoPresentado' | 'Cancelado';

// DTOs de Visitante
export interface VisitanteResponseDto {
    id: number;
    documento: string;
    nombres: string;
    apellidos: string;
    nombreCompleto: string;
    telefono?: string | null;
    correoElectronico?: string | null;
    fechaCreacion: string;
    totalTurnos: number;
}

export interface VisitanteCreateDto {
    documento: string;
    nombres: string;
    apellidos: string;
    telefono?: string | null;
    correoElectronico?: string | null;
}

export interface VisitanteUpdateDto {
    nombres: string;
    apellidos: string;
    telefono?: string | null;
    correoElectronico?: string | null;
}

// DTOs de Turno
export interface TurnoResponseDto {
    id: number;
    numero: number;
    codigo: string; // e.g. "T-001"
    fechaTurno: string;
    fechaCreacion: string;
    horaLlamado?: string | null;
    horaInicioAtencion?: string | null;
    horaFinalizacion?: string | null;
    estado: EstadoTurnoStr | string | number;
    estadoDescripcion?: string | null;
    prioridad: boolean;
    motivoVisita: string;
    sala: string;
    funcionario?: string | null;
    observaciones?: string | null;
    visitanteId: number;
    documentoVisitante: string;
    nombreVisitante: string;
}

export interface TurnoCreateDto {
    visitanteId?: number | null;
    documento?: string | null;
    nombres?: string | null;
    apellidos?: string | null;
    telefono?: string | null;
    correoElectronico?: string | null;
    sala: string;
    motivoVisita: string;
    prioridad: boolean;
    observaciones?: string | null;
}

export interface TurnoLlamarDto {
    funcionario: string;
    observaciones?: string | null;
}

export interface TurnoPublicoDto {
    codigo: string;
    sala: string;
    estado: string;
    horaLlamado?: string | null;
    prioridad: boolean;
}

export interface ResumenDiarioDto {
    fecha: string;
    totalTurnos: number;
    enEspera: number;
    llamados: number;
    enAtencion: number;
    atendidos: number;
    noPresentados: number;
    cancelados: number;
    turnosPorSala: { [key: string]: number };
}
