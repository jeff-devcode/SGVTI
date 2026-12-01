using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;

namespace SGVTI.Domain.Entities;

/// <summary>
/// Respuestas de preguntas de seguridad asignadas a un funcionario.
/// Mapeo 1:1 de tabla existente sgvti.funcionario_pseguridad
/// </summary>
public class FuncionarioPreguntaSeguridad : IAuditableEntity
{
    public int IdFpseguridad { get; set; }

    public int IdFuncionario { get; set; }

    public int IdPreguntaSeg { get; set; }

    public DateTime? DfechaReg { get; set; } = CaracasTime.Hoy;

    public string Srespuesta { get; set; } = string.Empty;

    public int NusuarioCreacion { get; set; } = 1;

    public DateTime DfechaCreacion { get; set; } = DateTime.UtcNow;

    public int? NusuarioActualizacion { get; set; }

    public DateTime? DfechaActualizacion { get; set; }

    // Relaciones
    public virtual Funcionario Funcionario { get; set; } = null!;

    public virtual PreguntaSeguridad PreguntaSeguridad { get; set; } = null!;
}
