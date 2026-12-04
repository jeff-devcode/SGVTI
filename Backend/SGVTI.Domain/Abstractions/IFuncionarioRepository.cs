using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Funcionarios
/// </summary>
public interface IFuncionarioRepository : IRepository<Funcionario, int>
{
    Task<IEnumerable<Funcionario>> GetAllWithDetailsAsync(bool soloActivos = true, CancellationToken cancellationToken = default);
    Task<Funcionario?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default);
    Task<Funcionario?> GetByCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Funcionario>> GetByCedulaAsync(int cedula, CancellationToken cancellationToken = default);
    Task<Funcionario?> GetByAliasAsync(string alias, CancellationToken cancellationToken = default);
    Task<bool> ExistsAliasAsync(string alias, int? excluirFuncionarioId = null, CancellationToken cancellationToken = default);
    Task<string> GetSiguienteAliasAsync(int salaId, CancellationToken cancellationToken = default);
    Task<string> GetSiguienteAliasPorPrefijoAsync(string prefijo, CancellationToken cancellationToken = default);
    Task<bool> ExistsCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
}

