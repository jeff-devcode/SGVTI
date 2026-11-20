using System.Text.Json.Serialization;

namespace SGVTI.Application.DTOs.Saime;

/// <summary>
/// Respuesta cruda de la API SAIME (snake_case).
/// Solo se usa para deserializar la respuesta externa.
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

/// <summary>
/// Datos de la persona devueltos a nuestro frontend (camelCase).
/// </summary>
public class SaimePersonaDto
{
    public int Numcedula { get; set; }
    public string? Letra { get; set; }
    public string? PrimerNombre { get; set; }
    public string? SegundoNombre { get; set; }
    public string? PrimerApellido { get; set; }
    public string? SegundoApellido { get; set; }
    public string? Sexo { get; set; }
    public string? FechaNacimiento { get; set; }
    public string? CodObjecion { get; set; }
    public string NombreCompleto { get; set; } = string.Empty;
}
