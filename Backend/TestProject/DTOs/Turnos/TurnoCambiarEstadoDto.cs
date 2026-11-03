using System.ComponentModel.DataAnnotations;
using SGVTI.Core.Enums;

namespace SGVTI.DTOs.Turnos;

/// <summary>
/// Modelo para registrar transiciones de estado en el flujo del turno
/// (ej. Iniciar atención, Atendido, No presentado, Cancelado).
/// </summary>
public class TurnoCambiarEstadoDto
{
    /// <summary>
    /// Nuevo estado al que transiciona el turno.
    /// </summary>
    [Required(ErrorMessage = "El nuevo estado es obligatorio.")]
    public EstadoTurno NuevoEstado { get; set; }

    /// <summary>
    /// Funcionario que ejecuta o confirma la acción.
    /// </summary>
    [MaxLength(150)]
    public string? Funcionario { get; set; }

    /// <summary>
    /// Observaciones, motivos o incidencias (ej. motivo de no presentación, reprogramación, notas finales).
    /// </summary>
    [MaxLength(500)]
    public string? Observaciones { get; set; }
}

