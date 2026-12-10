using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Turno de atención en cola
/// Mapeo de tabla existente sgvti.turnos
/// </summary>
public class Turno : IAuditableEntity
{
    public int IdTurno { get; set; }

    public int VisitaId { get; set; }

    public int SalaId { get; set; }

    public int Nnumero { get; set; }

    public string Scodigo { get; set; } = string.Empty;

    public string Sprioridad { get; set; } = "Normal";

    public string? Estado { get; set; } = "EnEspera";

    public DateTime DfechaCreadoEn { get; set; } = DateTime.UtcNow;

    /// <summary>
    /// Marca del primer/último llamado. Queda sin valor (DateTime.MinValue) hasta
    /// que el turno se llame realmente.
    /// </summary>
    public DateTime DfechaLlamadoEn { get; set; }

    /// <summary>
    /// Marca del inicio de atención. Queda sin valor hasta que el agente inicie
    /// la atención.
    /// </summary>
    public DateTime DfechaInicioAtencionEn { get; set; }

    /// <summary>
    /// Marca de finalización. Queda sin valor hasta que el turno se finalice o
    /// se transfiera.
    /// </summary>
    public DateTime DfechaFinalizadoEn { get; set; }

    public int FuncionarioId { get; set; }

    public int SalaOrigenId { get; set; }

    public string? SmotivoCammbio { get; set; }

    /// <summary>
    /// Cantidad de llamados registrados en el historial. No se persiste en la tabla.
    /// </summary>
    [NotMapped]
    public int CantidadLlamados { get; set; }

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    public virtual Visita Visita { get; set; } = null!;

    public virtual Sala Sala { get; set; } = null!;

    public virtual Funcionario Funcionario { get; set; } = null!;

    public virtual ICollection<HistorialTurno> HistorialTurnos { get; set; } = new List<HistorialTurno>();
}
