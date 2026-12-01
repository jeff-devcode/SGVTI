using SGVTI.Application.DTOs.TiposAtencion;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.TiposAtencion;

public interface ITipoAtencionService
{
    Task<IEnumerable<TipoAtencionResponseDto>> GetAllAsync(bool soloActivos = true);
    Task<TipoAtencionResponseDto?> GetByIdAsync(int id);
    Task<TipoAtencionResponseDto> CreateAsync(TipoAtencionCreateDto dto);
    Task<TipoAtencionResponseDto?> UpdateAsync(int id, TipoAtencionUpdateDto dto);
}

public class TipoAtencionService : ITipoAtencionService
{
    private readonly ITipoAtencionRepository _repository;
    private readonly ISalaRepository _salaRepository;

    public TipoAtencionService(
        ITipoAtencionRepository repository,
        ISalaRepository salaRepository)
    {
        _repository = repository;
        _salaRepository = salaRepository;
    }

    public async Task<IEnumerable<TipoAtencionResponseDto>> GetAllAsync(bool soloActivos = true)
    {
        var lista = await _repository.GetAllWithSalaAsync(soloActivos);
        return lista.Select(MapToDto);
    }

    public async Task<TipoAtencionResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdWithSalaAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<TipoAtencionResponseDto> CreateAsync(TipoAtencionCreateDto dto)
    {
        var entity = new TipoAtencion
        {
            Snombre = dto.Snombre.Trim(),
            Sdescripcion = dto.Sdescripcion?.Trim(),
            SalaId = dto.SalaId,
            Benabled = true
        };

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();

        if (entity.Sala is null && entity.SalaId.HasValue && entity.SalaId.Value > 0)
        {
            entity.Sala = await _salaRepository.GetByIdAsync(entity.SalaId.Value);
        }

        return MapToDto(entity);
    }

    public async Task<TipoAtencionResponseDto?> UpdateAsync(int id, TipoAtencionUpdateDto dto)
    {
        var entity = await _repository.GetByIdWithSalaAsync(id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre.Trim();
        entity.Sdescripcion = dto.Sdescripcion?.Trim();
        entity.Benabled = dto.Benabled;
        entity.SalaId = dto.SalaId;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();

        if (entity.SalaId.HasValue && (entity.Sala is null || entity.Sala.IdSala != entity.SalaId.Value))
        {
            entity.Sala = await _salaRepository.GetByIdAsync(entity.SalaId.Value);
        }

        return MapToDto(entity);
    }

    private static TipoAtencionResponseDto MapToDto(TipoAtencion t) => new()
    {
        IdTipoAtencion = t.IdTipoAtencion,
        Snombre = t.Snombre,
        Sdescripcion = t.Sdescripcion,
        Benabled = t.Benabled,
        SalaId = t.SalaId,
        NombreSala = t.Sala?.Snombre,
        DfechaCreacion = t.DfechaCreacion
    };
}
