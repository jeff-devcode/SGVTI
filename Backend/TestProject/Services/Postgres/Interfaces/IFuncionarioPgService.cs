using SGVTI.DTOs.Postgres;

namespace SGVTI.Services.Postgres.Interfaces;

public interface IFuncionarioPgService
{
    Task<IEnumerable<PgFuncionarioResponseDto>> GetAllAsync(bool soloActivos = true);
    Task<PgFuncionarioResponseDto?> GetByIdAsync(int id);
    Task<PgFuncionarioResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula);
    Task<PgFuncionarioResponseDto> CreateAsync(PgFuncionarioCreateDto dto);
    Task<PgFuncionarioResponseDto?> UpdateAsync(int id, PgFuncionarioUpdateDto dto);
    Task<PgFuncionarioResponseDto?> LoginAsync(PgLoginDto dto);
}
