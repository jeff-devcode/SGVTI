using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Visitantes
/// </summary>
public interface IVisitanteRepository : IRepository<Visitante, int>
{
    Task<IEnumerable<Visitante>> SearchAsync(string? busqueda = null, CancellationToken cancellationToken = default);
    Task<Visitante?> GetByCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
    Task<bool> ExistsCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default);
}

