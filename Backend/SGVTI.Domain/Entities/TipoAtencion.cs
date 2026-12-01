using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Tipo de atención o trámite
/// Mapeo de tabla existente sgvti.tipos_atencion
/// </summary>
public class TipoAtencion : IAuditableEntity
{
    public int IdTipoAtencion { get; set; }

    public string Snombre { get; set; } = string.Empty;

    public string? Sdescripcion { get; set; }

    public bool Benabled { get; set; } = true;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    public int? SalaId { get; set; }

    public virtual Sala? Sala { get; set; }

    public virtual ICollection<Visita> Visitas { get; set; } = new List<Visita>();
}
