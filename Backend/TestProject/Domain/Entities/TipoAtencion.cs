using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Tipo de atención o trámite
/// Mapeo de tabla existente sgvti.tipos_atencion
/// </summary>
[Table("tipos_atencion", Schema = "sgvti")]
public class TipoAtencion : IAuditableEntity
{
    [Key]
    [Column("id_tipo_atencion")]
    public int IdTipoAtencion { get; set; }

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

    [Column("sala_id")]
    public int? SalaId { get; set; }

    [ForeignKey(nameof(SalaId))]
    public virtual Sala? Sala { get; set; }

    public virtual ICollection<Visita> Visitas { get; set; } = new List<Visita>();
}

