using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Rol de funcionario en el sistema
/// Mapeo de tabla existente sgvti.roles
/// </summary>
public class Rol : IAuditableEntity
{
    public int IdRol { get; set; }

    public string Sdescripcion { get; set; } = string.Empty;

    public bool Benabled { get; set; } = true;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    public virtual ICollection<Funcionario> Funcionarios { get; set; } = new List<Funcionario>();
}
