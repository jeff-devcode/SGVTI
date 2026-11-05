namespace SGVTI.DTOs.Postgres;

public class PgSalaResponseDto
{
    public int IdSala { get; set; }
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class PgSalaCreateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
}

public class PgSalaUpdateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; } = true;
}

