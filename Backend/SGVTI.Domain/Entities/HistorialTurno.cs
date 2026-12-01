using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Historial de auditoría y eventos sobre un turno
/// Mapeo de tabla existente sgvti.historial_turnos
/// </summary>
public class HistorialTurno : IAuditableEntity
{
    public int IdHistorialTurno { get; set; }

    public int TurnoId { get; set; }

    public int FuncionarioId { get; set; }

    public string Saccion { get; set; } = string.Empty;

    public string SestadoAnterior { get; set; } = string.Empty;

    public string SestadoNuevo { get; set; } = string.Empty;

    public string Sdetalle { get; set; } = string.Empty;

    public DateTime DfechaEvento { get; set; } = DateTime.UtcNow;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    public virtual Turno Turno { get; set; } = null!;

    public virtual Funcionario Funcionario { get; set; } = null!;
}
