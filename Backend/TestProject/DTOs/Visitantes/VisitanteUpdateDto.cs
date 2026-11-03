using System.ComponentModel.DataAnnotations;

namespace SGVTI.DTOs.Visitantes;

/// <summary>
/// Modelo de datos para la actualización de un visitante existente.
/// </summary>
public class VisitanteUpdateDto
{
    [Required(ErrorMessage = "Los nombres del visitante son obligatorios.")]
    [MaxLength(100, ErrorMessage = "Los nombres no pueden exceder 100 caracteres.")]
    public string Nombres { get; set; } = string.Empty;

    [Required(ErrorMessage = "Los apellidos del visitante son obligatorios.")]
    [MaxLength(100, ErrorMessage = "Los apellidos no pueden exceder 100 caracteres.")]
    public string Apellidos { get; set; } = string.Empty;

    [MaxLength(30, ErrorMessage = "El teléfono no puede exceder 30 caracteres.")]
    public string? Telefono { get; set; }

    [EmailAddress(ErrorMessage = "El formato de correo electrónico no es válido.")]
    [MaxLength(120, ErrorMessage = "El correo no puede exceder 120 caracteres.")]
    public string? CorreoElectronico { get; set; }
}

