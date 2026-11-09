using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Visitante o ciudadano atendido
/// Mapeo de tabla existente sgvti.visitantes
/// </summary>
[Table("visitantes", Schema = "sgvti")]
public class Visitante : IAuditableEntity
{
    [Key]
    [Column("id_visitante")]
    public int IdVisitante { get; set; }

    [Required]
    [MaxLength(1)]
    [Column("snacionalidad")]
    public string Snacionalidad { get; set; } = "V";

    [Column("ncedula_ident")]
    public int NcedulaIdent { get; set; }

    [Required]
    [Column("sprimer_apellido")]
    public string SprimerApellido { get; set; } = string.Empty;

    [Column("ssegundo_apellido")]
    public string? SsegundoApellido { get; set; }

    [Required]
    [Column("sprimer_nombre")]
    public string SprimerNombre { get; set; } = string.Empty;

    [Column("ssegundo_nombre")]
    public string? SsegundoNombre { get; set; }

    [Column("nnumero_telfmovil")]
    public uint? NnumeroTelfmovil { get; set; }

    [Column("benabled")]
    public bool Benabled { get; set; } = true;

    [Column("nusuario_creacion")]
    public int NusuarioCreacion { get; set; } = 1;

    [Column("dfecha_creacion")]
    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    [Column("nusuario_actualizacion")]
    public int? NusuarioActualizacion { get; set; }

    [Column("dfecha_actualizacion")]
    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    public virtual ICollection<Visita> Visitas { get; set; } = new List<Visita>();

    // Propiedades calculadas de conveniencia
    [NotMapped]
    public string Documento => $"{Snacionalidad}-{NcedulaIdent}";

    [NotMapped]
    public string Nombres => string.IsNullOrWhiteSpace(SsegundoNombre) ? SprimerNombre : $"{SprimerNombre} {SsegundoNombre}";

    [NotMapped]
    public string Apellidos => string.IsNullOrWhiteSpace(SsegundoApellido) ? SprimerApellido : $"{SprimerApellido} {SsegundoApellido}";

    [NotMapped]
    public string NombreCompleto => $"{Nombres} {Apellidos}".Trim();
}

