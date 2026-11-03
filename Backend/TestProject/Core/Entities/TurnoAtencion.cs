using SGVTI.Core.Enums;

namespace SGVTI.Core.Entities;

/// <summary>
/// Representa un turno de atención generado para un visitante en una sala específica.
/// Controla el ciclo de vida de la convocatoria y la atención.
/// </summary>
public class TurnoAtencion : BaseEntity
{
    /// <summary>
    /// Número correlativo del turno dentro del día y sala (ej. 1, 2, 25).
    /// </summary>
    public int Numero { get; set; }

    /// <summary>
    /// Código alfanumérico formateado del turno (ej. T-001, T-025).
    /// </summary>
    public string Codigo { get; set; } = string.Empty;

    /// <summary>
    /// Fecha de emisión del turno (para control diario de secuencias y reportes).
    /// </summary>
    public DateOnly FechaTurno { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow);

    /// <summary>
    /// Fecha y hora en la que el funcionario llamó al visitante.
    /// </summary>
    public DateTime? HoraLlamado { get; set; }

    /// <summary>
    /// Fecha y hora en que se inició formalmente la atención del ciudadano.
    /// </summary>
    public DateTime? HoraInicioAtencion { get; set; }

    /// <summary>
    /// Fecha y hora en que finalizó la atención.
    /// </summary>
    public DateTime? HoraFinalizacion { get; set; }

    /// <summary>
    /// Estado actual del turno dentro del flujo de atención.
    /// </summary>
    public EstadoTurno Estado { get; set; } = EstadoTurno.EnEspera;

    /// <summary>
    /// Indica si el turno cuenta con atención preferencial (adultos mayores, discapacidad, etc.).
    /// </summary>
    public bool Prioridad { get; set; } = false;

    /// <summary>
    /// Motivo del trámite o tipo de atención solicitada (ej. Asesoría Laboral, Reclamo, Denuncia).
    /// </summary>
    public string MotivoVisita { get; set; } = string.Empty;

    /// <summary>
    /// Sala o taquilla de atención asignada (ej. Sala 01, Sala 02 - Reclamos).
    /// </summary>
    public string Sala { get; set; } = string.Empty;

    /// <summary>
    /// Nombre o identificador del funcionario asignado a la atención.
    /// </summary>
    public string? Funcionario { get; set; }

    /// <summary>
    /// Observaciones, justificaciones o notas de reasignación.
    /// </summary>
    public string? Observaciones { get; set; }

    /// <summary>
    /// Identificador del visitante asignado.
    /// </summary>
    public long VisitanteId { get; set; }

    /// <summary>
    /// Propiedad de navegación hacia la entidad Visitante.
    /// </summary>
    public Visitante? Visitante { get; set; }
}

