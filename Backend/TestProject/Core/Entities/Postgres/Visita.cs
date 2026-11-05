using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace SGVTI.Core.Entities.Postgres;

/// <summary>
/// Registra cada ingreso diario del ciudadano a la sede de la Inspectoría.
/// Permite asociar múltiples turnos a un mismo ingreso.
/// Mapeada a la tabla existente: sgvti.visitas
/// </summary>
[Table("visitas", Schema = "sgvti")]
public class Visita
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("visitante_id")]
    public long VisitanteId { get; set; }

    [Column("tipo_atencion_id")]
    public long TipoAtencionId { get; set; }

    [Column("receptor_id")]
    public long ReceptorId { get; set; }

    [Column("fecha_ingreso")]
    public DateTime FechaIngreso { get; set; } = DateTime.UtcNow;

    [MaxLength(500)]
    [Column("observacion")]
    public string? Observacion { get; set; }

    // Relaciones
    [ForeignKey(nameof(VisitanteId))]
    public virtual Visitante Visitante { get; set; } = null!;

    [ForeignKey(nameof(TipoAtencionId))]
    public virtual TipoAtencion TipoAtencion { get; set; } = null!;

    [ForeignKey(nameof(ReceptorId))]
    public virtual Funcionario Receptor { get; set; } = null!;

    public virtual ICollection<Turno> Turnos { get; set; } = new List<Turno>();
}

