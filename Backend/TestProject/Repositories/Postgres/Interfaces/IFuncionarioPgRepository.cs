using SGVTI.Core.Entities.Postgres;

namespace SGVTI.Repositories.Postgres.Interfaces;

/// <summary>
/// Contrato de repositorio de acceso a datos para funcionarios en PostgreSQL (sgvti.funcionarios)
/// </summary>
public interface IFuncionarioPgRepository
{
    Task<Funcionario?> GetByIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Funcionario?> GetByCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
    Task<bool> ExistsCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
    Task<Funcionario> AddAsync(Funcionario funcionario, CancellationToken cancellationToken = default);
    Task UpdateAsync(Funcionario funcionario, CancellationToken cancellationToken = default);
}

