using SGVTI.Application.DTOs.Saime;

namespace SGVTI.Application.UseCases.Saime;

/// <summary>
/// Puerto de salida hacia el servicio externo SAIME.
/// La implementación concreta vive en la capa de infraestructura.
/// </summary>
public interface ISaimeService
{
    /// <summary>
    /// Consulta una cédula en la API externa SAIME.
    /// Devuelve null cuando SAIME no tiene el registro (404).
    /// </summary>
    Task<SaimePersonaDto?> BuscarAsync(string letra, int numcedula, CancellationToken cancellationToken = default);
}
