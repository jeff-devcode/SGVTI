namespace SGVTI.Application.DTOs.Saime;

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
