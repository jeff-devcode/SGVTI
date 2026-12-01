using SGVTI.Application.DTOs.Auth;

namespace SGVTI.Application.UseCases.Auth;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterFuncionarioDto dto, CancellationToken cancellationToken = default);
    Task<AuthResponseDto?> LoginAsync(LoginDto dto, CancellationToken cancellationToken = default);
}

