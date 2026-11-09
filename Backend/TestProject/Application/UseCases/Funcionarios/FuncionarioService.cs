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
}

public class FuncionarioService : IFuncionarioService
{
    private readonly IFuncionarioRepository _repository;
    private readonly IPasswordHashService _passwordHashService;

    public FuncionarioService(IFuncionarioRepository repository, IPasswordHashService passwordHashService)
    {
        _repository = repository;
        _passwordHashService = passwordHashService;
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

        entity.SpasswordHash = _passwordHashService.HashPassword(entity, dto.SpasswordHash);

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();

        var recargado = await _repository.GetByIdWithDetailsAsync(entity.IdFuncionario);
        return MapToDto(recargado ?? entity);
    }

    public async Task<FuncionarioResponseDto?> UpdateAsync(int id, FuncionarioUpdateDto dto)
    {
        var entity = await _repository.GetByIdAsync(id);
        if (entity is null) return null;

        entity.SprimerNombre = dto.SprimerNombre.Trim();
        entity.SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim();
        entity.SprimerApellido = dto.SprimerApellido.Trim();
        entity.SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim();
        entity.RolId = dto.RolId;
        entity.SalaId = dto.SalaId;
        entity.Benabled = dto.Benabled;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();

        var recargado = await _repository.GetByIdWithDetailsAsync(id);
        return MapToDto(recargado ?? entity);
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
        DfechaCreacion = f.DfechaCreacion
    };
}
