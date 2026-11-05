namespace SGVTI.DTOs.Postgres;

public class PgEstadoTurnoResponseDto
{
    public int IdEstadoTurno { get; set; }
    public string Snombre { get; set; } = string.Empty;
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class PgEstadoTurnoCreateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string Sdescripcion { get; set; } = string.Empty;
}

public class PgEstadoTurnoUpdateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; } = true;
}

