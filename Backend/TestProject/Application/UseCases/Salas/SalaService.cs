using SGVTI.Application.DTOs.Salas;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Salas;

public interface ISalaService
{
    Task<IEnumerable<SalaResponseDto>> GetAllAsync(bool soloActivas = true);
    Task<SalaResponseDto?> GetByIdAsync(int id);
    Task<SalaResponseDto> CreateAsync(SalaCreateDto dto);
    Task<SalaResponseDto?> UpdateAsync(int id, SalaUpdateDto dto);
    Task<bool> DeleteSoftAsync(int id);
}

public class SalaService : ISalaService
{
    private readonly ISalaRepository _repository;

    public SalaService(ISalaRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<SalaResponseDto>> GetAllAsync(bool soloActivas = true)
    {
        var salas = await _repository.GetAllAsync(soloActivas);
        return salas.Select(MapToDto);
    }

    public async Task<SalaResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<SalaResponseDto> CreateAsync(SalaCreateDto dto)
    {
        var entity = new Sala
        {
            Snombre = dto.Snombre.Trim(),
            Sdescripcion = dto.Sdescripcion?.Trim(),
            Benabled = true
        };

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<SalaResponseDto?> UpdateAsync(int id, SalaUpdateDto dto)
    {
        var entity = await _repository.GetByIdAsync(id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre.Trim();
        entity.Sdescripcion = dto.Sdescripcion?.Trim();
        entity.Benabled = dto.Benabled;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<bool> DeleteSoftAsync(int id)
    {
        var entity = await _repository.GetByIdAsync(id);
        if (entity is null) return false;

        entity.Benabled = false;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();
        return true;
    }

    private static SalaResponseDto MapToDto(Sala s) => new()
    {
        IdSala = s.IdSala,
        Snombre = s.Snombre,
        Sdescripcion = s.Sdescripcion,
        Benabled = s.Benabled,
        DfechaCreacion = s.DfechaCreacion
    };
}
