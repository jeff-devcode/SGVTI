using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface ITipoAtencionPgService
{
    Task<IEnumerable<PgTipoAtencionResponseDto>> GetAllAsync(bool soloActivos = true);
    Task<PgTipoAtencionResponseDto?> GetByIdAsync(int id);
    Task<PgTipoAtencionResponseDto> CreateAsync(PgTipoAtencionCreateDto dto);
    Task<PgTipoAtencionResponseDto?> UpdateAsync(int id, PgTipoAtencionUpdateDto dto);
}

