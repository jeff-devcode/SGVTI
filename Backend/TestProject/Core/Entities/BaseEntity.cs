namespace SGVTI.Core.Entities;

/// <summary>
/// Entidad base que provee identificador y marcas de tiempo de auditoría.
/// </summary>
public abstract class BaseEntity
{
    public long Id { get; set; }
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    public DateTime? FechaModificacion { get; set; }
}

