using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Salas
/// </summary>
public interface ISalaRepository : IRepository<Sala, int>
{
    Task<IEnumerable<Sala>> GetAllAsync(bool soloActivas = true, CancellationToken cancellationToken = default);
    Task<Sala?> GetByNombreAsync(string nombre, CancellationToken cancellationToken = default);

    /// <summary>
    /// Indica si ya existe una sala con el nombre indicado, ignorando mayúsculas y
    /// espacios. Permite excluir la propia sala al momento de editar.
    /// </summary>
    Task<bool> ExistsByNombreAsync(string nombre, int? excluirId = null, CancellationToken cancellationToken = default);
}

