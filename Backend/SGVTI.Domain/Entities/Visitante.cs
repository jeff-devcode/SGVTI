using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Visitante o ciudadano atendido
/// Mapeo de tabla existente sgvti.visitantes
/// </summary>
public class Visitante : IAuditableEntity
{
    public int IdVisitante { get; set; }

    public string Snacionalidad { get; set; } = "V";

    public int NcedulaIdent { get; set; }

    public string SprimerApellido { get; set; } = string.Empty;

    public string? SsegundoApellido { get; set; }

    public string SprimerNombre { get; set; } = string.Empty;

    public string? SsegundoNombre { get; set; }

    public uint? NnumeroTelfmovil { get; set; }

    public bool Benabled { get; set; } = true;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    public virtual ICollection<Visita> Visitas { get; set; } = new List<Visita>();

    // Propiedades calculadas de conveniencia
    public string Documento => $"{Snacionalidad}-{NcedulaIdent}";

    public string Nombres => string.IsNullOrWhiteSpace(SsegundoNombre) ? SprimerNombre : $"{SprimerNombre} {SsegundoNombre}";

    public string Apellidos => string.IsNullOrWhiteSpace(SsegundoApellido) ? SprimerApellido : $"{SprimerApellido} {SsegundoApellido}";

    public string NombreCompleto => $"{Nombres} {Apellidos}".Trim();
}
