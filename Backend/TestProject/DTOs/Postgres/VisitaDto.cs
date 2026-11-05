namespace SGVTI.DTOs.Postgres;

public class PgVisitaResponseDto
{
    public int IdVisita { get; set; }
    public int VisitanteId { get; set; }
    public string NombreVisitante { get; set; } = string.Empty;
    public string DocumentoVisitante { get; set; } = string.Empty;
    public int TipoAtencionId { get; set; }
    public string NombreTipoAtencion { get; set; } = string.Empty;
    public int ReceptorId { get; set; }
    public string NombreReceptor { get; set; } = string.Empty;
    public DateTime DfechaIngreso { get; set; }
    public string? Sobservacion { get; set; }
    public bool BingresoEquipo { get; set; }
    public string? SserialEquipo { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class PgVisitaCreateDto
{
    public int VisitanteId { get; set; }
    public int TipoAtencionId { get; set; }
    public int ReceptorId { get; set; }
    public string? Sobservacion { get; set; }
    public bool BingresoEquipo { get; set; } = true;
    public string? SserialEquipo { get; set; }
}

