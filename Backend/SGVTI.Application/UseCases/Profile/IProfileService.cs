using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Application.DTOs.Profile;

namespace SGVTI.Application.UseCases.Profile;

public interface IProfileService
{
    Task<bool> ChangePasswordAsync(int funcionarioId, ChangePasswordDto dto, CancellationToken cancellationToken = default);
    Task<FuncionarioResponseDto?> GetProfileAsync(int funcionarioId, CancellationToken cancellationToken = default);
}

