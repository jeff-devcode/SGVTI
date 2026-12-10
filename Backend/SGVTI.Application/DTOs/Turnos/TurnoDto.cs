namespace SGVTI.Application.DTOs.Turnos;

public class TurnoResponseDto
{
    public int IdTurno { get; set; }
    public string Scodigo { get; set; } = string.Empty;
    public int Nnumero { get; set; }
    public string? Estado { get; set; }
    public string Sprioridad { get; set; } = string.Empty;
    public int SalaId { get; set; }
    public string NombreSala { get; set; } = string.Empty;
    public int TipoAtencionId { get; set; }
    public string NombreTipoAtencion { get; set; } = string.Empty;
    public int VisitaId { get; set; }
    public string NombreVisitante { get; set; } = string.Empty;
    public string DocumentoVisitante { get; set; } = string.Empty;
    public int FuncionarioId { get; set; }
    public string NombreFuncionario { get; set; } = string.Empty;
    public string SaliasFuncionario { get; set; } = string.Empty;
    public string? SmotivoCammbio { get; set; }
    public int CantidadLlamados { get; set; }
    public DateTime DfechaCreadoEn { get; set; }
    public DateTime? DfechaLlamadoEn { get; set; }
    public DateTime? DfechaInicioAtencionEn { get; set; }
    public DateTime? DfechaFinalizadoEn { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class TurnoCreateDto
{
    public int VisitaId { get; set; }
    public int SalaId { get; set; }
    public string Sprioridad { get; set; } = "Normal";
    public int FuncionarioId { get; set; }
}

public class TurnoCambioEstadoDto
{
    public int FuncionarioId { get; set; }
    public string? Detalle { get; set; }
    public string? Motivo { get; set; }
}

public class TurnoReasignarDto
{
    public int FuncionarioId { get; set; }
    public string? Detalle { get; set; }
}

public class TurnoReasignarAtencionDto
{
    public int SalaId { get; set; }
    public int TipoAtencionId { get; set; }
    public bool Prioritario { get; set; }
}

public class TurnoPublicoDto
{
    public int IdTurno { get; set; }
    public int SalaId { get; set; }
    public int Nnumero {get; set; }
    public string Scodigo { get; set; } = string.Empty;
    public string NombreSala { get; set; } = string.Empty;
    public string? Estado { get; set; }
    public string Sprioridad { get; set; } = string.Empty;
    public string NombreVisitante { get; set; } = string.Empty;
    public string DocumentoVisitante { get; set; } = string.Empty;
    public string? SaliasFuncionario { get; set; }
    public DateTime DfechaCreadoEn { get; set; }
    public DateTime? DfechaLlamadoEn { get; set; }
}

public class ResumenDiarioDto
{
    public DateTime Fecha { get; set; }
    public int TotalTurnos { get; set; }
    public int EnEspera { get; set; }
    public int Llamados { get; set; }
    public int EnAtencion { get; set; }
    public int Atendidos { get; set; }
    public int NoPresentados { get; set; }
    public int Cancelados { get; set; }
    public int Transferidos { get; set; }
    public Dictionary<string, int> TurnosPorSala { get; set; } = new();
}

