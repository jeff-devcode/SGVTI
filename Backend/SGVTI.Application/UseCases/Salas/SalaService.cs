using SGVTI.Application.DTOs.Salas;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;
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
    private readonly ITurnoRepository _turnoRepository;

    public SalaService(ISalaRepository repository, ITurnoRepository turnoRepository)
    {
        _repository = repository;
        _turnoRepository = turnoRepository;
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
        var nombre = ValidarNombre(dto.Snombre);

        if (SalasSistema.EsOtros(nombre))
        {
            throw new ReglaNegocioException(
                "La sala \"Otros\" es administrada por el sistema y no puede crearse manualmente.",
                TipoErrorNegocio.Validacion);
        }

        if (await _repository.ExistsByNombreAsync(nombre))
        {
            throw new ReglaNegocioException(
                $"Ya existe una sala con el nombre \"{nombre}\".",
                TipoErrorNegocio.Conflicto);
        }

        var entity = new Sala
        {
            Snombre = nombre,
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

        ValidarSalaSistema(entity);
        var nombre = ValidarNombre(dto.Snombre);

        if (await _repository.ExistsByNombreAsync(nombre, id))
        {
            throw new ReglaNegocioException(
                $"Ya existe una sala con el nombre \"{nombre}\".",
                TipoErrorNegocio.Conflicto);
        }

        if (entity.Benabled && !dto.Benabled)
        {
            await ValidarSinTurnosActivosAsync(entity, "inhabilitar");
        }

        entity.Snombre = nombre;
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

        ValidarSalaSistema(entity);

        if (entity.Benabled)
        {
            await ValidarSinTurnosActivosAsync(entity, "inhabilitar");
        }

        entity.Benabled = false;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();
        return true;
    }

    private async Task ValidarSinTurnosActivosAsync(Sala sala, string accion)
    {
        if (await _turnoRepository.TieneTurnosActivosEnSalaAsync(sala.IdSala))
        {
            throw new ReglaNegocioException(
                $"No se puede {accion} la sala \"{sala.Snombre}\" porque tiene turnos en estado Llamado o En Atención. " +
                "Finalice o reasigne esos turnos antes de continuar.",
                TipoErrorNegocio.Conflicto);
        }
    }

    private static string ValidarNombre(string? nombre)
    {
        var limpio = (nombre ?? string.Empty).Trim();
        if (limpio.Length == 0)
        {
            throw new ReglaNegocioException(
                "El nombre de la sala es obligatorio.",
                TipoErrorNegocio.Validacion);
        }

        return limpio;
    }

    private static void ValidarSalaSistema(Sala sala)
    {
        if (SalasSistema.EsOtros(sala.Snombre))
        {
            throw new ReglaNegocioException(
                "La sala \"Otros\" es administrada por el sistema y no puede modificarse ni inhabilitarse.",
                TipoErrorNegocio.NoAutorizado);
        }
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
