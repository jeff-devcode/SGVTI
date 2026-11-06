using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.Visitantes;
using SGVTI.Data.Persistence;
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
    private readonly ApplicationDbContext _db;

    public VisitanteService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<VisitanteResponseDto>> GetAllAsync(string? busqueda = null)
    {
        var query = _db.Visitantes.AsNoTracking().Where(v => v.Benabled);

        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            var trimmed = busqueda.Trim();
            var pattern = $"%{trimmed}%";
            bool esNumero = int.TryParse(trimmed, out int cedula);

            query = query.Where(v =>
                EF.Functions.ILike(v.SprimerNombre, pattern) ||
                EF.Functions.ILike(v.SprimerApellido, pattern) ||
                (v.SsegundoNombre != null && EF.Functions.ILike(v.SsegundoNombre, pattern)) ||
                (v.SsegundoApellido != null && EF.Functions.ILike(v.SsegundoApellido, pattern)) ||
                (esNumero && v.NcedulaIdent == cedula)
            );
        }

        return await query.OrderBy(v => v.SprimerApellido).Select(v => MapToDto(v)).ToListAsync();
    }

    public async Task<VisitanteResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Visitantes.AsNoTracking().FirstOrDefaultAsync(v => v.IdVisitante == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<VisitanteResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula)
    {
        var nac = nacionalidad.Trim().ToUpper();
        var entity = await _db.Visitantes.AsNoTracking()
            .FirstOrDefaultAsync(v => v.Snacionalidad == nac && v.NcedulaIdent == cedula);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<VisitanteResponseDto> CreateAsync(VisitanteCreateDto dto)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();
        var existe = await _db.Visitantes.AnyAsync(v => v.Snacionalidad == nac && v.NcedulaIdent == dto.NcedulaIdent);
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
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Visitantes.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<VisitanteResponseDto?> UpdateAsync(int id, VisitanteUpdateDto dto)
    {
        var entity = await _db.Visitantes.FindAsync(id);
        if (entity is null) return null;

        entity.SprimerNombre = dto.SprimerNombre.Trim();
        entity.SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim();
        entity.SprimerApellido = dto.SprimerApellido.Trim();
        entity.SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim();
        entity.NnumeroTelfmovil = dto.NnumeroTelfmovil;
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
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

