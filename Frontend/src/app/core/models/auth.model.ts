/**
 * Modelos y DTOs para Autenticación y Perfil
 * Alineados al OpenAPI 3.1.0 de la API SGVTI
 */
import { PgFuncionarioResponseDto } from './funcionario.model';

export interface LoginDto {
    snacionalidad?: string; // 'V', 'E' o 'J'
    ncedulaIdent: number;
    password: string;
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

