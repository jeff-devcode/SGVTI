using SGVTI.Core.Enums;

namespace SGVTI.DTOs.Turnos;

/// <summary>
/// Modelo de respuesta con el detalle integral del turno.
/// </summary>
public class TurnoResponseDto
{
    public long Id { get; set; }
    public int Numero { get; set; }
    public string Codigo { get; set; } = string.Empty;
    public DateOnly FechaTurno { get; set; }
    public DateTime FechaCreacion { get; set; }
    public DateTime? HoraLlamado { get; set; }
    public DateTime? HoraInicioAtencion { get; set; }
    public DateTime? HoraFinalizacion { get; set; }
    public EstadoTurno Estado { get; set; }
    public string EstadoDescripcion => Estado.ToString();
    public bool Prioridad { get; set; }
    public string MotivoVisita { get; set; } = string.Empty;
    public string Sala { get; set; } = string.Empty;
    public string? Funcionario { get; set; }
    public string? Observaciones { get; set; }

    public long VisitanteId { get; set; }
    public string DocumentoVisitante { get; set; } = string.Empty;
    public string NombreVisitante { get; set; } = string.Empty;
}

