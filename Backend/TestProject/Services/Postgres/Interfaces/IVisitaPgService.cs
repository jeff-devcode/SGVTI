using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface IVisitaPgService
{
    Task<PgVisitaResponseDto?> GetByIdAsync(int id);
    Task<IEnumerable<PgVisitaResponseDto>> GetByVisitanteAsync(int visitanteId);
    Task<PgVisitaResponseDto> CreateAsync(PgVisitaCreateDto dto);
}

