namespace SGVTI.DTOs.Turnos;

/// <summary>
/// Modelo optimizado para pantallas públicas de llamado en salas de espera.
/// Por privacidad y seguridad, no expone datos personales sensibles del ciudadano.
/// </summary>
public class TurnoPublicoDto
{
    public string Codigo { get; set; } = string.Empty;
    public string Sala { get; set; } = string.Empty;
    public string Estado { get; set; } = string.Empty;
    public DateTime? HoraLlamado { get; set; }
    public bool Prioridad { get; set; }
}

