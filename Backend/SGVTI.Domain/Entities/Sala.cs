using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Sala o taquilla de atención
/// Mapeo de tabla existente sgvti.salas
/// </summary>
public class Sala : IAuditableEntity
{
    public int IdSala { get; set; }

    public string Snombre { get; set; } = string.Empty;

    public string? Sdescripcion { get; set; }

    public bool Benabled { get; set; } = true;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    public virtual ICollection<Funcionario> Funcionarios { get; set; } = new List<Funcionario>();
    public virtual ICollection<Turno> Turnos { get; set; } = new List<Turno>();
    public virtual ICollection<TipoAtencion> TiposAtencion { get; set; } = new List<TipoAtencion>();
}
