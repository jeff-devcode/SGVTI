using System.ComponentModel.DataAnnotations;

namespace SGVTI.DTOs.Turnos;

/// <summary>
/// Modelo de datos para registrar un turno.
/// Permite asociar un visitante existente o registrar sus datos personales de forma simultánea.
/// </summary>
public class TurnoCreateDto
{
    /// <summary>
    /// Identificador del visitante si ya está registrado en el sistema.
    /// </summary>
    public long? VisitanteId { get; set; }

    /// <summary>
    /// Documento de identidad del visitante (requerido si VisitanteId no es provisto).
    /// </summary>
    [MaxLength(30)]
    public string? Documento { get; set; }

    /// <summary>
    /// Nombres del visitante (requerido si VisitanteId no es provisto).
    /// </summary>
    [MaxLength(100)]
    public string? Nombres { get; set; }

    /// <summary>
    /// Apellidos del visitante (requerido si VisitanteId no es provisto).
    /// </summary>
    [MaxLength(100)]
    public string? Apellidos { get; set; }

    /// <summary>
    /// Teléfono de contacto opcional.
    /// </summary>
    [MaxLength(30)]
    public string? Telefono { get; set; }

    /// <summary>
    /// Correo electrónico opcional.
    /// </summary>
    [MaxLength(120)]
    public string? CorreoElectronico { get; set; }

    /// <summary>
    /// Sala o taquilla de atención asignada por el receptor (ej. Sala 01, Sala 02 - Reclamos).
    /// </summary>
    [Required(ErrorMessage = "La sala de atención es obligatoria.")]
    [MaxLength(100, ErrorMessage = "La sala no puede exceder 100 caracteres.")]
    public string Sala { get; set; } = string.Empty;

    /// <summary>
    /// Motivo de la visita o tipo de atención requerida.
    /// </summary>
    [Required(ErrorMessage = "El motivo de la visita es obligatorio.")]
    [MaxLength(150, ErrorMessage = "El motivo no puede exceder 150 caracteres.")]
    public string MotivoVisita { get; set; } = string.Empty;

    /// <summary>
    /// Indica si el caso es de atención preferencial.
    /// </summary>
    public bool Prioridad { get; set; } = false;

    /// <summary>
    /// Observaciones iniciales registradas en recepción.
    /// </summary>
    [MaxLength(500)]
    public string? Observaciones { get; set; }
}

