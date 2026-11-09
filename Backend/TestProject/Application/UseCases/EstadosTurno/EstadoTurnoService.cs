using SGVTI.Application.DTOs.EstadosTurno;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.EstadosTurno;

public interface IEstadoTurnoService
{
    Task<IEnumerable<EstadoTurnoResponseDto>> GetAllAsync();
    Task<EstadoTurnoResponseDto?> GetByIdAsync(int id);
    Task<EstadoTurnoResponseDto> CreateAsync(EstadoTurnoCreateDto dto);
    Task<EstadoTurnoResponseDto?> UpdateAsync(int id, EstadoTurnoUpdateDto dto);
}

public class EstadoTurnoService : IEstadoTurnoService
{
    private readonly IEstadoTurnoRepository _repository;

    public EstadoTurnoService(IEstadoTurnoRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<EstadoTurnoResponseDto>> GetAllAsync()
    {
        var estados = await _repository.GetAllAsync();
        return estados.OrderBy(e => e.Snombre).Select(MapToDto);
    }

    public async Task<EstadoTurnoResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<EstadoTurnoResponseDto> CreateAsync(EstadoTurnoCreateDto dto)
    {
        var entity = new EstadoTurno
        {
            Snombre = dto.Snombre.Trim(),
            Sdescripcion = dto.Sdescripcion.Trim(),
            Benabled = true
        };

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<EstadoTurnoResponseDto?> UpdateAsync(int id, EstadoTurnoUpdateDto dto)
    {
        var entity = await _repository.GetByIdAsync(id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre.Trim();
        entity.Sdescripcion = dto.Sdescripcion.Trim();
        entity.Benabled = dto.Benabled;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static EstadoTurnoResponseDto MapToDto(EstadoTurno e) => new()
    {
        IdEstadoTurno = e.IdEstadoTurno,
        Snombre = e.Snombre,
        Sdescripcion = e.Sdescripcion,
        Benabled = e.Benabled,
        DfechaCreacion = e.DfechaCreacion
    };
}
