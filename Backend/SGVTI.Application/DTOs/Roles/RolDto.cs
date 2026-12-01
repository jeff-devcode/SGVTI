namespace SGVTI.Application.DTOs.Roles;

public class RolResponseDto
{
    public int IdRol { get; set; }
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
}

public class RolCreateDto
{
    public string Sdescripcion { get; set; } = string.Empty;
}

public class RolUpdateDto
{
    public string Sdescripcion { get; set; } = string.Empty;
    public bool Benabled { get; set; } = true;
}

