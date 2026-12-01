using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Estado de turno
/// Mapeo de tabla existente sgvti.estados_turno
/// </summary>
public class EstadoTurno : IAuditableEntity
{
    public int IdEstadoTurno { get; set; }

    public string Snombre { get; set; } = string.Empty;

    public string Sdescripcion { get; set; } = string.Empty;

    public bool Benabled { get; set; } = true;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }
}
