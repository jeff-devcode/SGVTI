using SGVTI.Application.DTOs.TiposAtencion;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;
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
        ValidarNombre(dto.Snombre);
        if (!dto.SalaId.HasValue)
        {
            throw new ReglaNegocioException(
                "Debe seleccionar la sala a la que pertenece el motivo.",
                TipoErrorNegocio.Validacion);
        }

        var sala = await _salaRepository.GetByIdAsync(dto.SalaId.Value);
        if (sala is null || !sala.Benabled)
        {
            throw new ReglaNegocioException(
                "La sala seleccionada no existe o está inactiva.",
                TipoErrorNegocio.Validacion);
        }

        var entity = new TipoAtencion
        {
            Snombre = dto.Snombre.Trim(),
            Sdescripcion = dto.Sdescripcion?.Trim(),
            SalaId = sala.IdSala,
            Benabled = true
        };

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();

        // Se reconsulta con la sala incluida para no depender del seguimiento del contexto.
        var creado = await _repository.GetByIdWithSalaAsync(entity.IdTipoAtencion);
        return MapToDto(creado ?? entity);
    }

    public async Task<TipoAtencionResponseDto?> UpdateAsync(int id, TipoAtencionUpdateDto dto)
    {
        var entity = await _repository.GetByIdWithSalaAsync(id);
        if (entity is null) return null;

        ValidarNombre(dto.Snombre);
        if (!dto.SalaId.HasValue)
        {
            throw new ReglaNegocioException(
                "Debe seleccionar la sala a la que pertenece el motivo.",
                TipoErrorNegocio.Validacion);
        }

        var sala = await _salaRepository.GetByIdAsync(dto.SalaId.Value);
        if (sala is null || !sala.Benabled)
        {
            throw new ReglaNegocioException(
                "La sala seleccionada no existe o está inactiva.",
                TipoErrorNegocio.Validacion);
        }

        entity.Snombre = dto.Snombre.Trim();
        entity.Sdescripcion = dto.Sdescripcion?.Trim();
        entity.Benabled = dto.Benabled;
        entity.SalaId = sala.IdSala;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();

        // Se reconsulta con la sala incluida para reflejar el cambio de sala sin arrastrar
        // una entidad de sala ajena al seguimiento del contexto.
        var actualizado = await _repository.GetByIdWithSalaAsync(id);
        return MapToDto(actualizado ?? entity);
    }

    private static void ValidarNombre(string nombre)
    {
        if (string.IsNullOrWhiteSpace(nombre))
        {
            throw new ReglaNegocioException(
                "El nombre del motivo es obligatorio.",
                TipoErrorNegocio.Validacion);
        }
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
