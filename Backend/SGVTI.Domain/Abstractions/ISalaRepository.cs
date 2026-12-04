using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Salas
/// </summary>
public interface ISalaRepository : IRepository<Sala, int>
{
    Task<IEnumerable<Sala>> GetAllAsync(bool soloActivas = true, CancellationToken cancellationToken = default);
    Task<Sala?> GetByNombreAsync(string nombre, CancellationToken cancellationToken = default);
}

