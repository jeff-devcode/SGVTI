using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Tipos de Atención
/// </summary>
public interface ITipoAtencionRepository : IRepository<TipoAtencion, int>
{
    Task<IEnumerable<TipoAtencion>> GetAllWithSalaAsync(bool soloActivos = true, CancellationToken cancellationToken = default);
    Task<TipoAtencion?> GetByIdWithSalaAsync(int id, CancellationToken cancellationToken = default);
}

