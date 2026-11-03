namespace SGVTI.Core.Entities;

/// <summary>
/// Representa a un ciudadano o visitante en el sistema SGVTI.
/// Contiene su información personal y de contacto.
/// </summary>
public class Visitante : BaseEntity
{
    /// <summary>
    /// Documento de identidad (Cédula / Pasaporte / DNI, ej. V-12345678).
    /// </summary>
    public string Documento { get; set; } = string.Empty;

    /// <summary>
    /// Nombres del visitante.
    /// </summary>
    public string Nombres { get; set; } = string.Empty;

    /// <summary>
    /// Apellidos del visitante.
    /// </summary>
    public string Apellidos { get; set; } = string.Empty;

    /// <summary>
    /// Teléfono de contacto (opcional).
    /// </summary>
    public string? Telefono { get; set; }

    /// <summary>
    /// Correo electrónico (opcional).
    /// </summary>
    public string? CorreoElectronico { get; set; }

    /// <summary>
    /// Nombre completo del visitante.
    /// </summary>
    public string NombreCompleto => $"{Nombres} {Apellidos}".Trim();

    /// <summary>
    /// Colección de turnos asociados a este visitante.
    /// </summary>
    public ICollection<TurnoAtencion> Turnos { get; set; } = new List<TurnoAtencion>();
}

