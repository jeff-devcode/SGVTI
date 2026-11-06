namespace SGVTI.Application.DTOs.TiposAtencion;

public class TipoAtencionResponseDto
{
    public int IdTipoAtencion { get; set; }
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; }
    public int? SalaId { get; set; }
    public string? NombreSala { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class TipoAtencionCreateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public int? SalaId { get; set; }
}

public class TipoAtencionUpdateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string? Sdescripcion { get; set; }
    public bool Benabled { get; set; } = true;
    public int? SalaId { get; set; }
}

