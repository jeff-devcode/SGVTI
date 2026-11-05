using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface ITurnoPgService
{
    Task<IEnumerable<PgTurnoResponseDto>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado);
    Task<IEnumerable<PgTurnoResponseDto>> GetColaEsperaAsync(int? salaId);
    Task<IEnumerable<PgTurnoPublicoDto>> GetPantallaPublicaAsync(int limite = 20);
    Task<PgResumenDiarioDto> GetResumenDiarioAsync(DateTime? fecha);
    Task<PgTurnoResponseDto?> GetByIdAsync(int id);
    Task<PgTurnoResponseDto> RegistrarTurnoAsync(PgTurnoCreateDto dto);
    Task<PgTurnoResponseDto?> LlamarTurnoAsync(int id, PgTurnoCambioEstadoDto dto);
    Task<PgTurnoResponseDto?> IniciarAtencionAsync(int id, PgTurnoCambioEstadoDto dto);
    Task<PgTurnoResponseDto?> FinalizarAtencionAsync(int id, PgTurnoCambioEstadoDto dto);
    Task<PgTurnoResponseDto?> MarcarNoPresentadoAsync(int id, PgTurnoCambioEstadoDto dto);
    Task<PgTurnoResponseDto?> CancelarTurnoAsync(int id, PgTurnoCambioEstadoDto dto);
}

