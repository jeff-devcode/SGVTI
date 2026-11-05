using SGVTI.Core.Entities.Postgres;
using SGVTI.DTOs.Postgres;
using SGVTI.DTOs.Profile;
using SGVTI.Repositories.Postgres.Interfaces;

namespace SGVTI.Services.Auth;

/// <summary>
/// Implementación para la gestión de perfil y cambio seguro de contraseña
/// </summary>
public class ProfileService : IProfileService
{
    private readonly IFuncionarioPgRepository _repository;
    private readonly IPasswordHashService _passwordHashService;

    public ProfileService(IFuncionarioPgRepository repository, IPasswordHashService passwordHashService)
    {
        _repository = repository;
        _passwordHashService = passwordHashService;
    }

    public async Task<bool> ChangePasswordAsync(int funcionarioId, ChangePasswordDto dto, CancellationToken cancellationToken = default)
    {
        // 1. Obtener el funcionario
        var funcionario = await _repository.GetByIdAsync(funcionarioId, cancellationToken);
        if (funcionario == null || !funcionario.Benabled)
        {
            throw new KeyNotFoundException($"Funcionario con ID {funcionarioId} no encontrado o inactivo.");
        }

        // 2. Validar que la contraseña actual sea correcta
        var passwordValida = _passwordHashService.VerifyPassword(funcionario, funcionario.SpasswordHash, dto.CurrentPassword);
        if (!passwordValida)
        {
            throw new InvalidOperationException("La contraseña actual suministrada es incorrecta.");
        }

        // 3. Validar que la nueva contraseña no sea idéntica a la anterior
        if (dto.CurrentPassword == dto.NewPassword)
        {
            throw new InvalidOperationException("La nueva contraseña no puede ser idéntica a la contraseña actual.");
        }

        // 4. Hashear la nueva contraseña con PBKDF2
        funcionario.SpasswordHash = _passwordHashService.HashPassword(funcionario, dto.NewPassword);
        funcionario.NusuarioActualizacion = funcionarioId;
        funcionario.DfechaActualizacion = DateTime.UtcNow;

        // 5. Guardar cambios en base de datos
        await _repository.UpdateAsync(funcionario, cancellationToken);

        return true;
    }

    public async Task<PgFuncionarioResponseDto?> GetProfileAsync(int funcionarioId, CancellationToken cancellationToken = default)
    {
        var funcionario = await _repository.GetByIdAsync(funcionarioId, cancellationToken);
        return funcionario == null ? null : MapToDto(funcionario);
    }

    private static PgFuncionarioResponseDto MapToDto(Funcionario f) => new()
    {
        IdFuncionario = f.IdFuncionario,
        Snacionalidad = f.Snacionalidad,
        NcedulaIdent = f.NcedulaIdent,
        CedulaCompleta = f.CedulaCompleta,
        SprimerNombre = f.SprimerNombre,
        SsegundoNombre = f.SsegundoNombre,
        SprimerApellido = f.SprimerApellido,
        SsegundoApellido = f.SsegundoApellido,
        NombreCompleto = f.NombreCompleto,
        RolId = f.RolId,
        NombreRol = f.Rol?.Sdescripcion ?? string.Empty,
        SalaId = f.SalaId,
        NombreSala = f.Sala?.Snombre ?? string.Empty,
        Benabled = f.Benabled,
        DfechaCreacion = f.DfechaCreacion
    };
}

