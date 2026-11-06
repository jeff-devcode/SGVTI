using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Estado de turno
/// Mapeo de tabla existente sgvti.estados_turno
/// </summary>
[Table("estados_turno", Schema = "sgvti")]
public class EstadoTurno : IAuditableEntity
{
    [Key]
    [Column("id_estado_turno")]
    public int IdEstadoTurno { get; set; }

    [Required]
    [Column("snombre")]
    public string Snombre { get; set; } = string.Empty;

    [Required]
    [Column("sdescripcion")]
    public string Sdescripcion { get; set; } = string.Empty;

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
}

