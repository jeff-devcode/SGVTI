namespace SGVTI.Application.DTOs.Salas;

public class SalaResponseDto
{
    public int IdSala { get; set; }
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class SalaCreateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
}

public class SalaUpdateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; } = true;
}

