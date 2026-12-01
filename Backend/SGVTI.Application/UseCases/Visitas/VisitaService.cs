using SGVTI.Application.Abstractions;
using SGVTI.Application.DTOs.Visitas;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Visitas;

public interface IVisitaService
{
    Task<VisitaResponseDto?> GetByIdAsync(int id);
    Task<IEnumerable<VisitaResponseDto>> GetByVisitanteAsync(int visitanteId);
    Task<VisitaResponseDto> CreateAsync(VisitaCreateDto dto);
}

public class VisitaService : IVisitaService
{
    private readonly IVisitaRepository _repository;
    private readonly IClock _clock;

    public VisitaService(IVisitaRepository repository, IClock clock)
    {
        _repository = repository;
        _clock = clock;
    }

    public async Task<VisitaResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdWithDetailsAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<IEnumerable<VisitaResponseDto>> GetByVisitanteAsync(int visitanteId)
    {
        var lista = await _repository.GetByVisitanteAsync(visitanteId);
        return lista.Select(MapToDto);
    }

    public async Task<VisitaResponseDto> CreateAsync(VisitaCreateDto dto)
    {
        var entity = new Visita
        {
            VisitanteId = dto.VisitanteId,
            TipoAtencionId = dto.TipoAtencionId,
            ReceptorId = dto.ReceptorId,
            DfechaIngreso = _clock.UtcNow,
            Sobservacion = dto.Sobservacion?.Trim(),
            BingresoEquipo = dto.BingresoEquipo,
            SserialEquipo = dto.SserialEquipo?.Trim()
        };

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();

        var recargado = await _repository.GetByIdWithDetailsAsync(entity.IdVisita);
        return MapToDto(recargado ?? entity);
    }

    private static VisitaResponseDto MapToDto(Visita v) => new()
    {
        IdVisita = v.IdVisita,
        VisitanteId = v.VisitanteId,
        NombreVisitante = v.Visitante?.NombreCompleto ?? string.Empty,
        DocumentoVisitante = v.Visitante?.Documento ?? string.Empty,
        TipoAtencionId = v.TipoAtencionId,
        NombreTipoAtencion = v.TipoAtencion?.Snombre ?? string.Empty,
        ReceptorId = v.ReceptorId,
        NombreReceptor = v.Receptor?.NombreCompleto ?? string.Empty,
        DfechaIngreso = v.DfechaIngreso,
        Sobservacion = v.Sobservacion,
        BingresoEquipo = v.BingresoEquipo,
        SserialEquipo = v.SserialEquipo,
        DfechaCreacion = v.DfechaCreacion
    };
}
