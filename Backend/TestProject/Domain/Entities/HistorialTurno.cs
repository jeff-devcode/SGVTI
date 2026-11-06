using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Historial de auditoría y eventos sobre un turno
/// Mapeo de tabla existente sgvti.historial_turnos
/// </summary>
[Table("historial_turnos", Schema = "sgvti")]
public class HistorialTurno : IAuditableEntity
{
    [Key]
    [Column("id_historial_turno")]
    public int IdHistorialTurno { get; set; }

    [Column("turno_id")]
    public int TurnoId { get; set; }

    [Column("funcionario_id")]
    public int FuncionarioId { get; set; }

    [Required]
    [Column("saccion")]
    public string Saccion { get; set; } = string.Empty;

    [Required]
    [Column("sestado_anterior")]
    public string SestadoAnterior { get; set; } = string.Empty;

    [Required]
    [Column("sestado_nuevo")]
    public string SestadoNuevo { get; set; } = string.Empty;

    [Required]
    [Column("sdetalle")]
    public string Sdetalle { get; set; } = string.Empty;

    [Column("dfecha_evento")]
    public DateTime DfechaEvento { get; set; } = DateTime.UtcNow;

    [Column("nusuario_creacion")]
    public int NusuarioCreacion { get; set; } = 1;

    [Column("dfecha_creacion")]
    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    [Column("nusuario_actualizacion")]
    public int? NusuarioActualizacion { get; set; }

    [Column("dfecha_actualizacion")]
    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    [ForeignKey(nameof(TurnoId))]
    public virtual Turno Turno { get; set; } = null!;

    [ForeignKey(nameof(FuncionarioId))]
    public virtual Funcionario Funcionario { get; set; } = null!;
}

