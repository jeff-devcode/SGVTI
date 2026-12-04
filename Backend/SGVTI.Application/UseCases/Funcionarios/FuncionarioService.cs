using SGVTI.Application.Abstractions;
using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Application.UseCases.Auth;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;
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
    private readonly IRolRepository _rolRepository;
    private readonly ISalaRepository _salaRepository;

    public FuncionarioService(
        IFuncionarioRepository repository, 
        IPasswordHashService passwordHashService,
        ICurrentUserService currentUserService,
        IDefaultPasswordProvider defaultPasswordProvider,
        IRolRepository rolRepository,
        ISalaRepository salaRepository)
    {
        _repository = repository; 
        _passwordHashService = passwordHashService;
        _currentUserService = currentUserService;
        _defaultPasswordProvider = defaultPasswordProvider;
        _rolRepository = rolRepository;
        _salaRepository = salaRepository;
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
        var rol = await _rolRepository.GetByIdAsync(dto.RolId);
        var prefijoAlias = ObtenerPrefijoAliasPorRol(rol);
        var salaDestinoId = await ResolverSalaDestinoAsync(rol, dto.SalaId);

        var entity = new Funcionario
        {
            Snacionalidad = nac,
            NcedulaIdent = dto.NcedulaIdent,
            SprimerNombre = dto.SprimerNombre.Trim(),
            SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim(),
            SprimerApellido = dto.SprimerApellido.Trim(),
            SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim(),
            RolId = dto.RolId,
            SalaId = salaDestinoId,
            Benabled = true
        };

        string aliasGenerado = await AliasFuncionarioResolver.ResolverAsync(
            _repository,
            salaDestinoId,
            dto.SaliasFuncionario,
            prefijoRol: prefijoAlias);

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

        // Si no llega un rol válido, se conserva el actual.
        var rolDestinoId = dto.RolId > 0 ? dto.RolId : entity.RolId;
        var rolCambio = entity.RolId != rolDestinoId;
        var rolDestino = await _rolRepository.GetByIdAsync(rolDestinoId);
        var prefijoAlias = ObtenerPrefijoAliasPorRol(rolDestino);

        // Los roles que no son agente de atención siempre quedan en la sala "Otros".
        var salaDestino = await ResolverSalaDestinoAsync(rolDestino, dto.SalaId, entity.SalaId);
        var salaCambio = entity.SalaId != salaDestino;

        entity.SprimerNombre = dto.SprimerNombre.Trim();
        entity.SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim();
        entity.SprimerApellido = dto.SprimerApellido.Trim();
        entity.SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim();
        entity.RolId = rolDestinoId;
        entity.SalaId = salaDestino;

        // Solo se modifica el estado si el cliente lo envía explícitamente.
        // El formulario de edición no lo envía y así no se reactivan cuentas deshabilitadas.
        if (dto.Benabled.HasValue)
        {
            entity.Benabled = dto.Benabled.Value;
        }

        // Reglas del alias:
        // - cambio de rol: regenerar con el prefijo del nuevo rol si no se escribió otro alias
        // - omitido: conservar (o regenerar si cambió la sala)
        // - vacío: regenerar según la sala o el rol
        // - con texto: validar formato y unicidad global
        entity.SaliasFuncionario = await AliasFuncionarioResolver.ResolverAsync(
            _repository,
            salaDestino,
            dto.SaliasFuncionario,
            aliasActual: entity.SaliasFuncionario,
            salaCambio: salaCambio,
            excluirFuncionarioId: id,
            prefijoRol: prefijoAlias,
            rolCambio: rolCambio);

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

    /// <summary>
    /// Devuelve el prefijo del alias según el rol. Para el agente de atención
    /// se devuelve null para que el alias se genere con el nombre de la sala.
    /// </summary>
    private static string? ObtenerPrefijoAliasPorRol(Rol? rol)
    {
        if (rol is null || AliasFuncionario.EsRolAgenteAtencion(rol.Sdescripcion))
        {
            return null;
        }

        return AliasFuncionario.ObtenerPrefijoRol(rol.Sdescripcion);
    }

    /// <summary>
    /// Resuelve la sala del funcionario: los roles que no son agente de atención
    /// se asignan a la sala "Otros"; el agente conserva la sala seleccionada.
    /// </summary>
    private async Task<int> ResolverSalaDestinoAsync(Rol? rol, int salaSolicitada, int salaActual = 0)
    {
        if (rol is null || !AliasFuncionario.EsRolAgenteAtencion(rol.Sdescripcion))
        {
            var otros = await _salaRepository.GetByNombreAsync(SalasSistema.Otros);
            if (otros is not null)
            {
                return otros.IdSala;
            }
        }

        return salaSolicitada > 0 ? salaSolicitada : salaActual;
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
