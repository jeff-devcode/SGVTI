using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Visita o ingreso de un ciudadano a la sede
/// Mapeo de tabla existente sgvti.visitas
/// </summary>
[Table("visitas", Schema = "sgvti")]
public class Visita : IAuditableEntity
{
    [Key]
    [Column("id_visita")]
    public int IdVisita { get; set; }

    [Column("visitante_id")]
    public int VisitanteId { get; set; }

    [Column("tipo_atencion_id")]
    public int TipoAtencionId { get; set; }

    [Column("receptor_id")]
    public int ReceptorId { get; set; }

    [Column("dfecha_ingreso")]
    public DateTime DfechaIngreso { get; set; } = DateTime.UtcNow;

    [Column("sobservacion")]
    public string? Sobservacion { get; set; }

    [Column("nusuario_creacion")]
    public int NusuarioCreacion { get; set; } = 1;

    [Column("dfecha_creacion")]
    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    [Column("nusuario_actualizacion")]
    public int? NusuarioActualizacion { get; set; }

    [Column("dfecha_actualizacion")]
    public DateTime? DfechaActualizacion { get; set; }

    [Column("bingreso_equipo")]
    public bool BingresoEquipo { get; set; } = true;

    [Column("sserial_equipo")]
    public string? SserialEquipo { get; set; }

    // Relaciones
    [ForeignKey(nameof(VisitanteId))]
    public virtual Visitante Visitante { get; set; } = null!;

    [ForeignKey(nameof(TipoAtencionId))]
    public virtual TipoAtencion TipoAtencion { get; set; } = null!;

    [ForeignKey(nameof(ReceptorId))]
    public virtual Funcionario Receptor { get; set; } = null!;

    public virtual ICollection<Turno> Turnos { get; set; } = new List<Turno>();
}

