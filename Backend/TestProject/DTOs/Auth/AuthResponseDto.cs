using SGVTI.DTOs.Postgres;

namespace SGVTI.DTOs.Auth;

/// <summary>
/// Respuesta estructurada tras una autenticación o registro exitoso
/// </summary>
public class AuthResponseDto
{
    public bool Success { get; set; } = true;
    public string Mensaje { get; set; } = "Operación exitosa.";
    public string Token { get; set; } = string.Empty;
    public string TokenType { get; set; } = "Bearer";
    public int ExpiresInSeconds { get; set; }
    public PgFuncionarioResponseDto Funcionario { get; set; } = null!;
}

