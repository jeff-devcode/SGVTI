using System.ComponentModel.DataAnnotations;

namespace SGVTI.DTOs.Turnos;

/// <summary>
/// Modelo para registrar la convocatoria (llamado) de un turno por parte de un funcionario.
/// </summary>
public class TurnoLlamarDto
{
    /// <summary>
    /// Nombre o identificador del funcionario que convoca al visitante.
    /// </summary>
    [Required(ErrorMessage = "El funcionario responsable del llamado es obligatorio.")]
    [MaxLength(150, ErrorMessage = "El nombre del funcionario no puede exceder 150 caracteres.")]
    public string Funcionario { get; set; } = string.Empty;

    /// <summary>
    /// Observaciones opcionales del llamado.
    /// </summary>
    [MaxLength(500)]
    public string? Observaciones { get; set; }
}

