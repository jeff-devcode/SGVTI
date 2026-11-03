using SGVTI.Core.Entities;

namespace SGVTI.Repositories.Interfaces;

/// <summary>
/// Contrato de repositorio específico para operaciones de visitantes.
/// </summary>
public interface IVisitanteRepository : IRepository<Visitante>
{
    Task<Visitante?> GetByDocumentoAsync(string documento, CancellationToken cancellationToken = default);
    Task<Visitante?> GetWithTurnosAsync(long id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Visitante>> SearchAsync(string searchTerm, CancellationToken cancellationToken = default);
}

