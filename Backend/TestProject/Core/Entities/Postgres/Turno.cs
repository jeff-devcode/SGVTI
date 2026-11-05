using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace SGVTI.Core.Entities.Postgres;

/// <summary>
/// Representa el turno de atención asignado a una sala, su estado y marcas temporales.
/// Mapeada a la tabla existente: sgvti.turnos
/// </summary>
[Table("turnos", Schema = "sgvti")]
public class Turno
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("visita_id")]
    public long VisitaId { get; set; }

    [Column("sala_id")]
    public long SalaId { get; set; }

    [Column("estado_id")]
    public int EstadoId { get; set; }

    [Column("numero")]
    public int Numero { get; set; }

    [Required]
    [MaxLength(20)]
    [Column("codigo")]
    public string Codigo { get; set; } = string.Empty;

    [Column("prioridad")]
    public bool Prioridad { get; set; } = false;

    [Column("fecha_turno")]
    public DateOnly FechaTurno { get; set; }

    [Column("creado_en")]
    public DateTime CreadoEn { get; set; } = DateTime.UtcNow;

    [Column("llamado_en")]
    public DateTime? LlamadoEn { get; set; }

    [Column("inicio_atencion_en")]
    public DateTime? InicioAtencionEn { get; set; }

    [Column("finalizado_en")]
    public DateTime? FinalizadoEn { get; set; }

    [Column("funcionario_id")]
    public long? FuncionarioId { get; set; }

    [Column("sala_origen_id")]
    public long? SalaOrigenId { get; set; }

    [MaxLength(250)]
    [Column("motivo_cambio")]
    public string? MotivoCambio { get; set; }

    // Relaciones
    [ForeignKey(nameof(VisitaId))]
    public virtual Visita Visita { get; set; } = null!;

    [ForeignKey(nameof(SalaId))]
    public virtual Sala Sala { get; set; } = null!;

    [ForeignKey(nameof(EstadoId))]
    public virtual EstadoTurno EstadoTurno { get; set; } = null!;

    [ForeignKey(nameof(FuncionarioId))]
    public virtual Funcionario? Funcionario { get; set; }

    [ForeignKey(nameof(SalaOrigenId))]
    public virtual Sala? SalaOrigen { get; set; }

    public virtual ICollection<HistorialTurno> HistorialTurnos { get; set; } = new List<HistorialTurno>();
}

