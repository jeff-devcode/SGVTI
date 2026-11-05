using SGVTI.DTOs.Postgres;
using SGVTI.DTOs.Profile;

namespace SGVTI.Services.Auth;

/// <summary>
/// Contrato para la gestión del perfil de usuario y cambio de contraseña
/// </summary>
public interface IProfileService
{
    Task<bool> ChangePasswordAsync(int funcionarioId, ChangePasswordDto dto, CancellationToken cancellationToken = default);
    Task<PgFuncionarioResponseDto?> GetProfileAsync(int funcionarioId, CancellationToken cancellationToken = default);
}

