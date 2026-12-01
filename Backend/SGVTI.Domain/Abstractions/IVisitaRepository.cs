using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Visitas
/// </summary>
public interface IVisitaRepository : IRepository<Visita, int>
{
    Task<Visita?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default);
    Task<IEnumerable<Visita>> GetByVisitanteAsync(int visitanteId, CancellationToken cancellationToken = default);
}

