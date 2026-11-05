namespace SGVTI.DTOs.Postgres;

public class PgTipoAtencionResponseDto
{
    public int IdTipoAtencion { get; set; }
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; }
    public int? SalaId { get; set; }
    public string? NombreSala { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class PgTipoAtencionCreateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public int? SalaId { get; set; }
}

public class PgTipoAtencionUpdateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; } = true;
    public int? SalaId { get; set; }
}

