using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface IVisitantePgService
{
    Task<IEnumerable<PgVisitanteResponseDto>> GetAllAsync(string? busqueda = null);
    Task<PgVisitanteResponseDto?> GetByIdAsync(int id);
    Task<PgVisitanteResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula);
    Task<PgVisitanteResponseDto> CreateAsync(PgVisitanteCreateDto dto);
    Task<PgVisitanteResponseDto?> UpdateAsync(int id, PgVisitanteUpdateDto dto);
}

