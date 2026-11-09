namespace SGVTI.Application.DTOs.Visitantes;

public class VisitanteResponseDto
{
    public int IdVisitante { get; set; }
    public string Snacionalidad { get; set; } = string.Empty;
    public int NcedulaIdent { get; set; }
    public string Documento { get; set; } = string.Empty;
    public string SprimerNombre { get; set; } = string.Empty;
    public string? SsegundoNombre { get; set; }
    public string SprimerApellido { get; set; } = string.Empty;
    public string? SsegundoApellido { get; set; }
    public string NombreCompleto { get; set; } = string.Empty;
    public uint? NnumeroTelfmovil { get; set; }
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class VisitanteCreateDto
{
    public string Snacionalidad { get; set; } = "V";
    public int NcedulaIdent { get; set; }
    public string SprimerNombre { get; set; } = string.Empty;
    public string? SsegundoNombre { get; set; }
    public string SprimerApellido { get; set; } = string.Empty;
    public string? SsegundoApellido { get; set; }
    public uint? NnumeroTelfmovil { get; set; }
}

public class VisitanteUpdateDto
{
    public string SprimerNombre { get; set; } = string.Empty;
    public string? SsegundoNombre { get; set; }
    public string SprimerApellido { get; set; } = string.Empty;
    public string? SsegundoApellido { get; set; }
    public uint? NnumeroTelfmovil { get; set; }
    public bool Benabled { get; set; } = true;
}

