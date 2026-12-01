using System.Text.Json.Serialization;

namespace SGVTI.Infrastructure.ExternalServices;

/// <summary>
/// Respuesta cruda de la API SAIME (snake_case).
/// Es un detalle de la integración externa, por eso vive en infraestructura.
/// </summary>
internal sealed class SaimeApiResponse
{
    [JsonPropertyName("numcedula")]
    public int Numcedula { get; set; }

    [JsonPropertyName("letra")]
    public string? Letra { get; set; }

    [JsonPropertyName("primer_nombre")]
    public string? PrimerNombre { get; set; }

    [JsonPropertyName("segundo_nombre")]
    public string? SegundoNombre { get; set; }

    [JsonPropertyName("primer_apellido")]
    public string? PrimerApellido { get; set; }

    [JsonPropertyName("segundo_apellido")]
    public string? SegundoApellido { get; set; }

    [JsonPropertyName("sexo")]
    public string? Sexo { get; set; }

    [JsonPropertyName("fechanac")]
    public string? FechaNacimiento { get; set; }

    [JsonPropertyName("cod_objecion")]
    public string? CodObjecion { get; set; }
}
