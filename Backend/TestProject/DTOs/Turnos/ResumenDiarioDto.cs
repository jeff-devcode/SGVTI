namespace SGVTI.DTOs.Turnos;

/// <summary>
/// Indicadores y métricas operativas del día en curso.
/// </summary>
public class ResumenDiarioDto
{
    public DateOnly Fecha { get; set; }
    public int TotalTurnos { get; set; }
    public int EnEspera { get; set; }
    public int Llamados { get; set; }
    public int EnAtencion { get; set; }
    public int Atendidos { get; set; }
    public int NoPresentados { get; set; }
    public int Cancelados { get; set; }
    public Dictionary<string, int> TurnosPorSala { get; set; } = new();
}

