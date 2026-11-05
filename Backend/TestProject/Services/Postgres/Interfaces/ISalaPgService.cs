using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface ISalaPgService
{
    Task<IEnumerable<PgSalaResponseDto>> GetAllAsync(bool soloActivas = true);
    Task<PgSalaResponseDto?> GetByIdAsync(int id);
    Task<PgSalaResponseDto> CreateAsync(PgSalaCreateDto dto);
    Task<PgSalaResponseDto?> UpdateAsync(int id, PgSalaUpdateDto dto);
    Task<bool> DeleteSoftAsync(int id);
}

