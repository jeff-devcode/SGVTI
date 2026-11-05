using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface IEstadoTurnoPgService
{
    Task<IEnumerable<PgEstadoTurnoResponseDto>> GetAllAsync();
    Task<PgEstadoTurnoResponseDto?> GetByIdAsync(int id);
    Task<PgEstadoTurnoResponseDto> CreateAsync(PgEstadoTurnoCreateDto dto);
    Task<PgEstadoTurnoResponseDto?> UpdateAsync(int id, PgEstadoTurnoUpdateDto dto);
}

