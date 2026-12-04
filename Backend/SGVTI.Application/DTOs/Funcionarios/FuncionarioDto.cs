using System.ComponentModel.DataAnnotations;

namespace SGVTI.Application.DTOs.Funcionarios;

public class FuncionarioResponseDto
{
    public int IdFuncionario { get; set; }
    public string Snacionalidad { get; set; } = string.Empty;
    public int NcedulaIdent { get; set; }
    public string CedulaCompleta { get; set; } = string.Empty;
    public string SprimerNombre { get; set; } = string.Empty;
    public string? SsegundoNombre { get; set; }
    public string SprimerApellido { get; set; } = string.Empty;
    public string? SsegundoApellido { get; set; }
    public string NombreCompleto { get; set; } = string.Empty;
    public int RolId { get; set; }
    public string NombreRol { get; set; } = string.Empty;
    public int SalaId { get; set; }
    public string NombreSala { get; set; } = string.Empty;
    public bool Benabled { get; set; }
    public DateTime DfechaCreacion { get; set; }
    public string SaliasFuncionario {get; set;} = string.Empty;
}

public class FuncionarioCreateDto
{
    public string Snacionalidad { get; set; } = "V";
    public int NcedulaIdent { get; set; }
    public string SprimerNombre { get; set; } = string.Empty;
    public string? SsegundoNombre { get; set; }
    public string SprimerApellido { get; set; } = string.Empty;
    public string? SsegundoApellido { get; set; }
    public string SpasswordHash { get; set; } = string.Empty;
    public int RolId { get; set; }
    public int SalaId { get; set; }
    [StringLength(50, ErrorMessage = "El alias no puede superar 50 caracteres.")]
    public string? SaliasFuncionario { get; set; }
}

public class FuncionarioUpdateDto
{
    public string SprimerNombre { get; set; } = string.Empty;
    public string? SsegundoNombre { get; set; }
    public string SprimerApellido { get; set; } = string.Empty;
    public string? SsegundoApellido { get; set; }
    public int RolId { get; set; }
    public int SalaId { get; set; }
    public bool? Benabled { get; set; }
    /// <summary>
    /// Alias del funcionario. Si se omite o es null, se conserva el actual
    /// (salvo que cambie la sala). Si es cadena vacía, se regenera.
    /// </summary>
    [StringLength(50, ErrorMessage = "El alias no puede superar 50 caracteres.")]
    public string? SaliasFuncionario { get; set; }
}

/// <summary>
/// DTO opcional para suministrar una contraseña personalizada al restablecer.
/// Si se omite o está vacía, se aplica la contraseña por defecto ("Trabajo*2026").
/// </summary>
public class ResetPasswordDto
{
    public string? NewPassword { get; set; }
}

/// <summary>
/// Resultado del proceso de restablecimiento de contraseña administrativa.
/// </summary>
public class ResetPasswordResultDto
{
    public bool Success { get; set; } = true;
    public string Mensaje { get; set; } = string.Empty;
    public int IdFuncionario { get; set; }
    public string CedulaCompleta { get; set; } = string.Empty;
    public string NombreCompleto { get; set; } = string.Empty;
}

