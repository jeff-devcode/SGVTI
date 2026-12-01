namespace SGVTI.Application.DTOs.EstadosTurno;

public class EstadoTurnoResponseDto
{
    public int IdEstadoTurno { get; set; }
    public string Snombre { get; set; } = string.Empty;
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class EstadoTurnoCreateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string Sdescripcion { get; set; } = string.Empty;
}

public class EstadoTurnoUpdateDto
{
    public string Snombre { get; set; } = string.Empty;
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; } = true;
}

