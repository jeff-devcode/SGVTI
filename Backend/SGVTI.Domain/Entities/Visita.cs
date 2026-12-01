using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Visita o ingreso de un ciudadano a la sede
/// Mapeo de tabla existente sgvti.visitas
/// </summary>
public class Visita : IAuditableEntity
{
    public int IdVisita { get; set; }

    public int VisitanteId { get; set; }

    public int TipoAtencionId { get; set; }

    public int ReceptorId { get; set; }

    public DateTime DfechaIngreso { get; set; } = DateTime.UtcNow;

    public string? Sobservacion { get; set; }

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    public bool BingresoEquipo { get; set; } = true;

    public string? SserialEquipo { get; set; }

    // Relaciones
    public virtual Visitante Visitante { get; set; } = null!;

    public virtual TipoAtencion TipoAtencion { get; set; } = null!;

    public virtual Funcionario Receptor { get; set; } = null!;

    public virtual ICollection<Turno> Turnos { get; set; } = new List<Turno>();
}
