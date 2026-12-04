/**
 * Modelos y DTOs para Autenticación y Perfil
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */
import { PgFuncionarioResponseDto } from './funcionario.model';

export interface LoginDto {
    snacionalidad?: string; // 'V', 'E' o 'J'
    ncedulaIdent?: number;
    /** Alias (usuario) del funcionario. Si se envía, el login se resuelve por alias. */
    saliasFuncionario?: string;
    password: string;
    /** Indica que el login viene de la aplicación de escritorio (token de larga duración). */
    esEscritorio?: boolean;
}

export interface AuthResponseDto {
    success?: boolean;
    mensaje?: string;
    token?: string;
    tokenType?: string;
    expiresInSeconds?: number | string;
    funcionario?: PgFuncionarioResponseDto;
    /** Indica que el funcionario debe configurar sus preguntas de seguridad */
    requiereConfigurarPreguntasSeguridad?: boolean;
    /** Cantidad de preguntas de seguridad configuradas al momento del login */
    totalPreguntasSeguridadConfiguradas?: number;
}

export interface ChangePasswordDto {
    funcionarioId?: number | string | null;
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
}

/** Usuario recordado en el navegador para autocompletar el login */
export interface UsuarioRecordado {
    snacionalidad: string;
    ncedulaIdent: number;
    saliasFuncionario?: string;
}

// =========================================================================
// Recuperación de contraseña mediante preguntas de seguridad
// =========================================================================

export interface SolicitarRecuperacionDto {
    snacionalidad: string;
    ncedulaIdent: number;
}

export interface PreguntaRecuperacionDto {
    idPreguntaSeg: number;
    sdescripcion: string;
}

export interface PreguntasRecuperacionResponseDto {
    tienePreguntasConfiguradas: boolean;
    totalPreguntas: number;
    preguntas: PreguntaRecuperacionDto[];
    mensaje: string;
}

export interface RespuestaRecuperacionItemDto {
    idPreguntaSeg: number;
    respuesta: string;
}

export interface ValidarRespuestasRecuperacionDto extends SolicitarRecuperacionDto {
    respuestas: RespuestaRecuperacionItemDto[];
}

export interface ValidacionRespuestasResponseDto {
    success: boolean;
    mensaje: string;
    tokenRecuperacion: string;
    expiraEnSegundos: number;
}

export interface RestablecerPasswordRecuperacionDto {
    tokenRecuperacion: string;
    newPassword: string;
    confirmNewPassword: string;
}

export interface RecuperacionPasswordResultDto {
    success: boolean;
    mensaje: string;
}

