using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Turno de atención en cola
/// Mapeo de tabla existente sgvti.turnos
/// </summary>
[Table("turnos", Schema = "sgvti")]
public class Turno : IAuditableEntity
{
    [Key]
    [Column("id_turno")]
    public int IdTurno { get; set; }

    [Column("visita_id")]
    public int VisitaId { get; set; }

    [Column("sala_id")]
    public int SalaId { get; set; }

    [Column("nnumero")]
    public int Nnumero { get; set; }

    [Required]
    [Column("scodigo")]
    public string Scodigo { get; set; } = string.Empty;

    [Required]
    [Column("sprioridad")]
    public string Sprioridad { get; set; } = "Normal";

    [Column("estado")]
    public string? Estado { get; set; } = "EnEspera";

    [Column("dfecha_creado_en")]
    public DateTime DfechaCreadoEn { get; set; } = DateTime.UtcNow;

    [Column("dfecha_llamado_en")]
    public DateTime DfechaLlamadoEn { get; set; } = DateTime.UtcNow;

    [Column("dfecha_inicio_atencion_en")]
    public DateTime DfechaInicioAtencionEn { get; set; } = DateTime.UtcNow;

    [Column("dfecha_finalizado_en")]
    public DateTime DfechaFinalizadoEn { get; set; } = DateTime.UtcNow;

    [Column("funcionario_id")]
    public int FuncionarioId { get; set; }

    [Column("sala_origen_id")]
    public int SalaOrigenId { get; set; }

    [Column("smotivo_cammbio")]
    public string? SmotivoCammbio { get; set; }

    [Column("nusuario_creacion")]
    public int NusuarioCreacion { get; set; } = 1;

    [Column("dfecha_creacion")]
    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    [Column("nusuario_actualizacion")]
    public int? NusuarioActualizacion { get; set; }

    [Column("dfecha_actualizacion")]
    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    [ForeignKey(nameof(VisitaId))]
    public virtual Visita Visita { get; set; } = null!;

    [ForeignKey(nameof(SalaId))]
    public virtual Sala Sala { get; set; } = null!;

    [ForeignKey(nameof(FuncionarioId))]
    public virtual Funcionario Funcionario { get; set; } = null!;

    public virtual ICollection<HistorialTurno> HistorialTurnos { get; set; } = new List<HistorialTurno>();
}

