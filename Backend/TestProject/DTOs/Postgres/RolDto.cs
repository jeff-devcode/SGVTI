namespace SGVTI.DTOs.Postgres;

public class PgRolResponseDto
{
    public int IdRol { get; set; }
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class PgRolCreateDto
{
    public string Sdescripcion { get; set; } = string.Empty;
}

public class PgRolUpdateDto
{
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; } = true;
}

