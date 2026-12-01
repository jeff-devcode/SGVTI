using SGVTI.Application.DTOs.Visitantes;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Visitantes;

public interface IVisitanteService
{
    Task<IEnumerable<VisitanteResponseDto>> GetAllAsync(string? busqueda = null);
    Task<VisitanteResponseDto?> GetByIdAsync(int id);
    Task<VisitanteResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula);
    Task<VisitanteResponseDto> CreateAsync(VisitanteCreateDto dto);
    Task<VisitanteResponseDto?> UpdateAsync(int id, VisitanteUpdateDto dto);
}

public class VisitanteService : IVisitanteService
{
    private readonly IVisitanteRepository _repository;

    public VisitanteService(IVisitanteRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<VisitanteResponseDto>> GetAllAsync(string? busqueda = null)
    {
        var lista = await _repository.SearchAsync(busqueda);
        return lista.Select(MapToDto);
    }

    public async Task<VisitanteResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<VisitanteResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula)
    {
        var entity = await _repository.GetByCedulaAsync(nacionalidad, cedula);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<VisitanteResponseDto> CreateAsync(VisitanteCreateDto dto)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();
        var existe = await _repository.ExistsCedulaAsync(nac, dto.NcedulaIdent);
        if (existe)
            throw new InvalidOperationException($"Ya existe un visitante con cédula {nac}-{dto.NcedulaIdent}.");

        var entity = new Visitante
        {
            Snacionalidad = nac,
            NcedulaIdent = dto.NcedulaIdent,
            SprimerNombre = dto.SprimerNombre.Trim(),
            SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim(),
            SprimerApellido = dto.SprimerApellido.Trim(),
            SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim(),
            NnumeroTelfmovil = dto.NnumeroTelfmovil,
            Benabled = true
        };

        await _repository.AddAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<VisitanteResponseDto?> UpdateAsync(int id, VisitanteUpdateDto dto)
    {
        var entity = await _repository.GetByIdAsync(id);
        if (entity is null) return null;

        entity.SprimerNombre = dto.SprimerNombre.Trim();
        entity.SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim();
        entity.SprimerApellido = dto.SprimerApellido.Trim();
        entity.SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim();
        entity.NnumeroTelfmovil = dto.NnumeroTelfmovil;
        entity.Benabled = dto.Benabled;

        await _repository.UpdateAsync(entity);
        await _repository.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static VisitanteResponseDto MapToDto(Visitante v) => new()
    {
        IdVisitante = v.IdVisitante,
        Snacionalidad = v.Snacionalidad,
        NcedulaIdent = v.NcedulaIdent,
        Documento = v.Documento,
        SprimerNombre = v.SprimerNombre,
        SsegundoNombre = v.SsegundoNombre,
        SprimerApellido = v.SprimerApellido,
        SsegundoApellido = v.SsegundoApellido,
        NombreCompleto = v.NombreCompleto,
        NnumeroTelfmovil = v.NnumeroTelfmovil,
        Benabled = v.Benabled,
        DfechaCreacion = v.DfechaCreacion
    };
}
