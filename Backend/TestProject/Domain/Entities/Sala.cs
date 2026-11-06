using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Sala o taquilla de atención
/// Mapeo de tabla existente sgvti.salas
/// </summary>
[Table("salas", Schema = "sgvti")]
public class Sala : IAuditableEntity
{
    [Key]
    [Column("id_sala")]
    public int IdSala { get; set; }

    [Required]
    [Column("snombre")]
    public string Snombre { get; set; } = string.Empty;

    [Column("sdescripcion")]
    public string? Sdescripcion { get; set; }

    [Column("benabled")]
    public bool Benabled { get; set; } = true;

    [Column("nusuario_creacion")]
    public int NusuarioCreacion { get; set; } = 1;

    [Column("dfecha_creacion")]
    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    [Column("nusuario_actualizacion")]
    public int? NusuarioActualizacion { get; set; }

    [Column("dfecha_actualizacion")]
    public DateTime? DfechaActualizacion { get; set; }

    public virtual ICollection<Funcionario> Funcionarios { get; set; } = new List<Funcionario>();
    public virtual ICollection<Turno> Turnos { get; set; } = new List<Turno>();
    public virtual ICollection<TipoAtencion> TiposAtencion { get; set; } = new List<TipoAtencion>();
}

