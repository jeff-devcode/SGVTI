using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace SGVTI.Core.Entities.Postgres;

/// <summary>
/// Información de identificación personal de los ciudadanos o visitantes.
/// Mapeada a la tabla existente: sgvti.visitantes
/// </summary>
[Table("visitantes", Schema = "sgvti")]
public class Visitante
{
    [Key]
    [Column("id")]
    public long Id { get; set; }

    [Required]
    [MaxLength(20)]
    [Column("documento")]
    public string Documento { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    [Column("nombres")]
    public string Nombres { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    [Column("apellidos")]
    public string Apellidos { get; set; } = string.Empty;

    [MaxLength(30)]
    [Column("telefono")]
    public string? Telefono { get; set; }

    [MaxLength(120)]
    [Column("correo_electronico")]
    public string? CorreoElectronico { get; set; }

    [Column("fecha_creacion")]
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

    // Relaciones
    public virtual ICollection<Visita> Visitas { get; set; } = new List<Visita>();
}

