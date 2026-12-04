using SGVTI.Application.Abstractions;
using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Application.UseCases.Auth;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Funcionarios;

public interface IFuncionarioService
{
    Task<IEnumerable<FuncionarioResponseDto>> GetAllAsync(bool soloActivos = true);
    Task<FuncionarioResponseDto?> GetByIdAsync(int id);
    Task<FuncionarioResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula);
    Task<FuncionarioResponseDto> CreateAsync(FuncionarioCreateDto dto);
    Task<FuncionarioResponseDto?> UpdateAsync(int id, FuncionarioUpdateDto dto);
    Task<ResetPasswordResultDto> ResetPasswordAsync(int id, string? newPassword = null, CancellationToken cancellationToken = default);
}

public class FuncionarioService : IFuncionarioService
{
    private readonly IFuncionarioRepository _repository;
    private readonly IPasswordHashService _passwordHashService;
    private readonly ICurrentUserService _currentUserService;
    private readonly IDefaultPasswordProvider _defaultPasswordProvider;

    public FuncionarioService(
        IFuncionarioRepository repository, 
        IPasswordHashService passwordHashService,
        ICurrentUserService currentUserService,
        IDefaultPasswordProvider defaultPasswordProvider)
    {
        _repository = repository; 
        _passwordHashService = passwordHashService;
        _currentUserService = currentUserService;
        _defaultPasswordProvider = defaultPasswordProvider;
    }

    public async Task<IEnumerable<FuncionarioResponseDto>> GetAllAsync(bool soloActivos = true)
    {
        var lista = await _repository.GetAllWithDetailsAsync(soloActivos);
        return lista.Select(MapToDto);
    }

    public async Task<FuncionarioResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdWithDetailsAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<FuncionarioResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula)
    {
        var entity = await _repository.GetByCedulaAsync(nacionalidad, cedula);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<FuncionarioResponseDto> CreateAsync(FuncionarioCreateDto dto)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();
        var entity = new Funcionario
        {
            Snacionalidad = nac,
            NcedulaIdent = dto.NcedulaIdent,
            SprimerNombre = dto.SprimerNombre.Trim(),
            SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim(),
            SprimerApellido = dto.SprimerApellido.Trim(),
            SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim(),
            RolId = dto.RolId,
            SalaId = dto.SalaId,
            Benabled = true
        };

        string aliasGenerado = await AliasFuncionarioResolver.ResolverAsync(
            _repository,
            dto.SalaId,
            dto.SaliasFuncionario);

        entity.SaliasFuncionario = aliasGenerado;

        entity.SpasswordHash = string.IsNullOrWhiteSpace(dto.SpasswordHash)
            ? _passwordHashService.HashPassword(entity, _defaultPasswordProvider.GetDefaultResetPassword())
            : _passwordHashService.HashPassword(entity, dto.SpasswordHash);

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();

        var recargado = await _repository.GetByIdWithDetailsAsync(entity.IdFuncionario);
        return MapToDto(recargado ?? entity);
    }

    public async Task<FuncionarioResponseDto?> UpdateAsync(int id, FuncionarioUpdateDto dto)
    {
        var entity = await _repository.GetByIdAsync(id);
        if (entity is null) return null;

        // Si el cliente no envía una sala válida (por ejemplo, roles que no operan
        // desde sala), se conserva la sala actual para no romper la relación.
        var salaDestino = dto.SalaId > 0 ? dto.SalaId : entity.SalaId;
        var salaCambio = entity.SalaId != salaDestino;

        entity.SprimerNombre = dto.SprimerNombre.Trim();
        entity.SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim();
        entity.SprimerApellido = dto.SprimerApellido.Trim();
        entity.SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim();
        entity.RolId = dto.RolId;
        entity.SalaId = salaDestino;

        // Solo se modifica el estado si el cliente lo envía explícitamente.
        // El formulario de edición no lo envía y así no se reactivan cuentas deshabilitadas.
        if (dto.Benabled.HasValue)
        {
            entity.Benabled = dto.Benabled.Value;
        }

        // Reglas del alias:
        // - omitido: conservar (o regenerar si cambió la sala)
        // - vacío: regenerar según la sala
        // - con texto: validar formato y unicidad global
        entity.SaliasFuncionario = await AliasFuncionarioResolver.ResolverAsync(
            _repository,
            salaDestino,
            dto.SaliasFuncionario,
            aliasActual: entity.SaliasFuncionario,
            salaCambio: salaCambio,
            excluirFuncionarioId: id);

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();

        var recargado = await _repository.GetByIdWithDetailsAsync(id);
        return MapToDto(recargado ?? entity);
    }

    public async Task<ResetPasswordResultDto> ResetPasswordAsync(int id, string? newPassword = null, CancellationToken cancellationToken = default)
    {
        // 1. Regla de negocio y seguridad: Solo administradores
        if (!_currentUserService.IsAdmin)
        {
            throw new UnauthorizedAccessException("Operación denegada: solo los usuarios administradores pueden restablecer contraseñas.");
        }

        // 2. Buscar funcionario objetivo
        var funcionario = await _repository.GetByIdWithDetailsAsync(id, cancellationToken);
        if (funcionario == null)
        {
            throw new KeyNotFoundException($"Funcionario con ID {id} no encontrado.");
        }

        // 3. Determinar contraseña (por defecto 'Trabajo*2026' configurable)
        var passwordToSet = string.IsNullOrWhiteSpace(newPassword)
            ? _defaultPasswordProvider.GetDefaultResetPassword()
            : newPassword.Trim();

        // 4. Hashear y actualizar
        funcionario.SpasswordHash = _passwordHashService.HashPassword(funcionario, passwordToSet);

        await _repository.UpdateAsync(funcionario, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        return new ResetPasswordResultDto
        {
            Success = true,
            Mensaje = $"Contraseña restablecida exitosamente para {funcionario.NombreCompleto}.",
            IdFuncionario = funcionario.IdFuncionario,
            CedulaCompleta = funcionario.CedulaCompleta,
            NombreCompleto = funcionario.NombreCompleto
        };
    }

    private static FuncionarioResponseDto MapToDto(Funcionario f) => new()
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
        DfechaCreacion = f.DfechaCreacion,
        SaliasFuncionario = f.SaliasFuncionario
    };
}
