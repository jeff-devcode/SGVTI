using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface IRolPgService
{
    Task<IEnumerable<PgRolResponseDto>> GetAllAsync();
    Task<PgRolResponseDto?> GetByIdAsync(int id);
    Task<PgRolResponseDto> CreateAsync(PgRolCreateDto dto);
    Task<PgRolResponseDto?> UpdateAsync(int id, PgRolUpdateDto dto);
}

