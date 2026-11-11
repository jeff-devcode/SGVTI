using SGVTI.Application.DTOs.Funcionarios;

namespace SGVTI.Application.DTOs.Auth;

public class AuthResponseDto
{
    public bool Success { get; set; } = true;
    public string Mensaje { get; set; } = "Operación exitosa.";
    public string Token { get; set; } = string.Empty;
    public string TokenType { get; set; } = "Bearer";
    public int ExpiresInSeconds { get; set; }
    public FuncionarioResponseDto Funcionario { get; set; } = null!;
    public bool RequiereConfigurarPreguntasSeguridad { get; set; }
    public int TotalPreguntasSeguridadConfiguradas { get; set; }
}

