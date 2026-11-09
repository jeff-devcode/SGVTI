using SGVTI.Application.DTOs.Roles;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Roles;

public interface IRolService
{
    Task<IEnumerable<RolResponseDto>> GetAllAsync();
    Task<RolResponseDto?> GetByIdAsync(int id);
    Task<RolResponseDto> CreateAsync(RolCreateDto dto);
    Task<RolResponseDto?> UpdateAsync(int id, RolUpdateDto dto);
}

public class RolService : IRolService
{
    private readonly IRolRepository _repository;

    public RolService(IRolRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<RolResponseDto>> GetAllAsync()
    {
        var roles = await _repository.GetAllAsync();
        return roles.OrderBy(r => r.Sdescripcion).Select(MapToDto);
    }

    public async Task<RolResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<RolResponseDto> CreateAsync(RolCreateDto dto)
    {
        var entity = new Rol
        {
            Sdescripcion = dto.Sdescripcion.Trim(),
            Benabled = true
        };

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<RolResponseDto?> UpdateAsync(int id, RolUpdateDto dto)
    {
        var entity = await _repository.GetByIdAsync(id);
        if (entity is null) return null;

        entity.Sdescripcion = dto.Sdescripcion.Trim();
        entity.Benabled = dto.Benabled;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static RolResponseDto MapToDto(Rol r) => new()
    {
        IdRol = r.IdRol,
        Sdescripcion = r.Sdescripcion,
        Benabled = r.Benabled,
        DfechaCreacion = r.DfechaCreacion
    };
}
