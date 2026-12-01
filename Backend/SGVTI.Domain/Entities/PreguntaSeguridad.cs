using SGVTI.Domain.Abstractions;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Catálogo maestro de preguntas de seguridad del sistema SGVTI.
/// Mapeo 1:1 de tabla existente sgvti.preguntas_seg
/// </summary>
public class PreguntaSeguridad : IAuditableEntity
{
    public int IdPreguntaSeg { get; set; }

    public string Sdescripcion { get; set; } = string.Empty;

    public bool Benabled { get; set; } = true;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    public virtual ICollection<FuncionarioPreguntaSeguridad> FuncionarioPreguntas { get; set; } = new List<FuncionarioPreguntaSeguridad>();
}
