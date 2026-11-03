using SGVTI.Core.Enums;
using SGVTI.DTOs.Common;
using SGVTI.DTOs.Turnos;

namespace SGVTI.Services.Interfaces;

/// <summary>
/// Contrato de lógica de negocio para la gestión integral de turnos y colas de atención.
/// </summary>
public interface ITurnoAtencionService
{
    Task<ApiResponse<TurnoResponseDto>> GetByIdAsync(long id, CancellationToken cancellationToken = default);
    Task<ApiResponse<IReadOnlyList<TurnoResponseDto>>> GetTurnosDelDiaAsync(DateOnly? fecha = null, string? sala = null, EstadoTurno? estado = null, CancellationToken cancellationToken = default);
    Task<ApiResponse<IReadOnlyList<TurnoResponseDto>>> GetColaEsperaAsync(string? sala = null, CancellationToken cancellationToken = default);
    Task<ApiResponse<IReadOnlyList<TurnoPublicoDto>>> GetPantallaPublicaAsync(int limite = 10, CancellationToken cancellationToken = default);
    Task<ApiResponse<ResumenDiarioDto>> GetResumenDiarioAsync(DateOnly? fecha = null, CancellationToken cancellationToken = default);
    Task<ApiResponse<TurnoResponseDto>> RegistrarTurnoAsync(TurnoCreateDto dto, CancellationToken cancellationToken = default);
    Task<ApiResponse<TurnoResponseDto>> LlamarTurnoAsync(long id, TurnoLlamarDto dto, CancellationToken cancellationToken = default);
    Task<ApiResponse<TurnoResponseDto>> IniciarAtencionAsync(long id, string? funcionario, CancellationToken cancellationToken = default);
    Task<ApiResponse<TurnoResponseDto>> FinalizarAtencionAsync(long id, string? observaciones, CancellationToken cancellationToken = default);
    Task<ApiResponse<TurnoResponseDto>> RegistrarNoPresentadoAsync(long id, string? observaciones, CancellationToken cancellationToken = default);
    Task<ApiResponse<TurnoResponseDto>> CambiarEstadoAsync(long id, TurnoCambiarEstadoDto dto, CancellationToken cancellationToken = default);
    Task<ApiResponse<TurnoResponseDto>> TransferirSalaAsync(long id, string nuevaSala, string? motivo, string? funcionario, CancellationToken cancellationToken = default);
}

