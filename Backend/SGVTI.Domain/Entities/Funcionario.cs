using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Funcionario del organismo / usuario del sistema
/// Mapeo de tabla existente sgvti.funcionarios
/// </summary>
public class Funcionario : IAuditableEntity
{
    public int IdFuncionario { get; set; }

    public string Snacionalidad { get; set; } = "V";

    public int NcedulaIdent { get; set; }

    public string SprimerApellido { get; set; } = string.Empty;

    public string? SsegundoApellido { get; set; }

    public string SprimerNombre { get; set; } = string.Empty;

    public string? SsegundoNombre { get; set; }

    public string SpasswordHash { get; set; } = string.Empty;

    public int RolId { get; set; }

    public int SalaId { get; set; }

    public bool Benabled { get; set; } = true;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    public string SaliasFuncionario { get; set; } = string.Empty;

    // Relaciones
    public virtual Rol Rol { get; set; } = null!;

    public virtual Sala Sala { get; set; } = null!;

    public virtual ICollection<Turno> Turnos { get; set; } = new List<Turno>();
    public virtual ICollection<Visita> VisitasReceptor { get; set; } = new List<Visita>();
    public virtual ICollection<HistorialTurno> HistorialTurnos { get; set; } = new List<HistorialTurno>();
    public virtual ICollection<FuncionarioPreguntaSeguridad> PreguntasSeguridad { get; set; } = new List<FuncionarioPreguntaSeguridad>();

    // Propiedades calculadas de conveniencia
    public string NombreCompleto => $"{SprimerNombre} {SprimerApellido}".Trim();

    public string CedulaCompleta => $"{Snacionalidad}-{NcedulaIdent}";
}
