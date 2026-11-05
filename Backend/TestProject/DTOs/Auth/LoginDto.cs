using System.ComponentModel.DataAnnotations;

namespace SGVTI.DTOs.Auth;

/// <summary>
/// DTO para la autenticación de funcionarios
/// </summary>
public class LoginDto
{
    /// <summary>
    /// Nacionalidad: 'V', 'E' o 'J' (por defecto 'V')
    /// </summary>
    public string Snacionalidad { get; set; } = "V";

    /// <summary>
    /// Número de cédula de identidad del funcionario
    /// </summary>
    [Required(ErrorMessage = "La cédula de identidad es requerida.")]
    [Range(1, 999_999_999, ErrorMessage = "El número de cédula debe ser válido.")]
    public int NcedulaIdent { get; set; }

    /// <summary>
    /// Contraseña en texto plano a verificar
    /// </summary>
    [Required(ErrorMessage = "La contraseña es requerida.")]
    public string Password { get; set; } = string.Empty;
}

