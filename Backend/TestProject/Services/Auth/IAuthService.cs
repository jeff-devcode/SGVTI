using SGVTI.DTOs.Auth;

namespace SGVTI.Services.Auth;

/// <summary>
/// Contrato para el servicio de autenticación y registro de funcionarios
/// </summary>
public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterFuncionarioDto dto, CancellationToken cancellationToken = default);
    Task<AuthResponseDto?> LoginAsync(LoginDto dto, CancellationToken cancellationToken = default);
}

