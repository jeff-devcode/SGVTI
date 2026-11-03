namespace SGVTI.DTOs.Visitantes;

/// <summary>
/// Modelo de respuesta con la información detallada del visitante.
/// </summary>
public class VisitanteResponseDto
{
    public long Id { get; set; }
    public string Documento { get; set; } = string.Empty;
    public string Nombres { get; set; } = string.Empty;
    public string Apellidos { get; set; } = string.Empty;
    public string NombreCompleto { get; set; } = string.Empty;
    public string? Telefono { get; set; }
    public string? CorreoElectronico { get; set; }
    public DateTime FechaCreacion { get; set; }
    public int TotalTurnos { get; set; }
}

