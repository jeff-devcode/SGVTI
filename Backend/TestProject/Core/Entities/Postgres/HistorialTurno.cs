using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace SGVTI.Core.Entities.Postgres;

/// <summary>
/// Registra la trazabilidad completa y auditoría de eventos de un turno
/// (REGISTRO, LLAMADO, INICIAR, FINALIZAR, NO_PRESENTADO, TRANSFERIR).
/// Mapeada a la tabla existente: sgvti.historial_turnos
/// </summary>
[Table("historial_turnos", Schema = "sgvti")]
public class HistorialTurno
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Column("turno_id")]
    public long TurnoId { get; set; }

    [Column("funcionario_id")]
    public long FuncionarioId { get; set; }

    [Required]
    [MaxLength(50)]
    [Column("accion")]
    public string Accion { get; set; } = string.Empty;

    [MaxLength(30)]
    [Column("estado_anterior")]
    public string? EstadoAnterior { get; set; }

    [Required]
    [MaxLength(30)]
    [Column("estado_nuevo")]
    public string EstadoNuevo { get; set; } = string.Empty;

    [MaxLength(500)]
    [Column("detalle")]
    public string? Detalle { get; set; }

    [Column("fecha_evento")]
    public DateTime FechaEvento { get; set; } = DateTime.UtcNow;

    // Relaciones
    [ForeignKey(nameof(TurnoId))]
    public virtual Turno Turno { get; set; } = null!;

    [ForeignKey(nameof(FuncionarioId))]
    public virtual Funcionario Funcionario { get; set; } = null!;
}

