using SGVTI.Domain.Entities;

namespace SGVTI.Data.Repositories;

/// <summary>
/// Contrato de repositorio de acceso a datos para funcionarios
/// </summary>
public interface IFuncionarioRepository
{
    Task<Funcionario?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Funcionario?> GetByCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
    Task<bool> ExistsCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
    Task<Funcionario> AddAsync(Funcionario funcionario, CancellationToken cancellationToken = default);
    Task UpdateAsync(Funcionario funcionario, CancellationToken cancellationToken = default);
}

