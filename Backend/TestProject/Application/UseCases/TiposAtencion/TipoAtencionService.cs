using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.TiposAtencion;
using SGVTI.Data.Persistence;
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
    private readonly ApplicationDbContext _db;

    public TipoAtencionService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<TipoAtencionResponseDto>> GetAllAsync(bool soloActivos = true)
    {
        var query = _db.TiposAtencion.AsNoTracking().Include(t => t.Sala);
        IQueryable<TipoAtencion> filtrado = soloActivos ? query.Where(t => t.Benabled) : query;

        return await filtrado.OrderBy(t => t.Snombre).Select(t => new TipoAtencionResponseDto
        {
            IdTipoAtencion = t.IdTipoAtencion,
            Snombre = t.Snombre,
            Sdescripcion = t.Sdescripcion,
            Benabled = t.Benabled,
            SalaId = t.SalaId,
            NombreSala = t.Sala != null ? t.Sala.Snombre : null,
            DfechaCreacion = t.DfechaCreacion
        }).ToListAsync();
    }

    public async Task<TipoAtencionResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.TiposAtencion.AsNoTracking().Include(t => t.Sala)
            .FirstOrDefaultAsync(t => t.IdTipoAtencion == id);
        return entity is null ? null : new TipoAtencionResponseDto
        {
            IdTipoAtencion = entity.IdTipoAtencion,
            Snombre = entity.Snombre,
            Sdescripcion = entity.Sdescripcion,
            Benabled = entity.Benabled,
            SalaId = entity.SalaId,
            NombreSala = entity.Sala?.Snombre,
            DfechaCreacion = entity.DfechaCreacion
        };
    }

    public async Task<TipoAtencionResponseDto> CreateAsync(TipoAtencionCreateDto dto)
    {
        var entity = new TipoAtencion
        {
            Snombre = dto.Snombre.Trim(),
            Sdescripcion = dto.Sdescripcion?.Trim(),
            SalaId = dto.SalaId,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.TiposAtencion.Add(entity);
        await _db.SaveChangesAsync();

        await _db.Entry(entity).Reference(e => e.Sala).LoadAsync();
        return new TipoAtencionResponseDto
        {
            IdTipoAtencion = entity.IdTipoAtencion,
            Snombre = entity.Snombre,
            Sdescripcion = entity.Sdescripcion,
            Benabled = entity.Benabled,
            SalaId = entity.SalaId,
            NombreSala = entity.Sala?.Snombre,
            DfechaCreacion = entity.DfechaCreacion
        };
    }

    public async Task<TipoAtencionResponseDto?> UpdateAsync(int id, TipoAtencionUpdateDto dto)
    {
        var entity = await _db.TiposAtencion.Include(t => t.Sala).FirstOrDefaultAsync(t => t.IdTipoAtencion == id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre.Trim();
        entity.Sdescripcion = dto.Sdescripcion?.Trim();
        entity.Benabled = dto.Benabled;
        entity.SalaId = dto.SalaId;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        await _db.Entry(entity).Reference(e => e.Sala).LoadAsync();

        return new TipoAtencionResponseDto
        {
            IdTipoAtencion = entity.IdTipoAtencion,
            Snombre = entity.Snombre,
            Sdescripcion = entity.Sdescripcion,
            Benabled = entity.Benabled,
            SalaId = entity.SalaId,
            NombreSala = entity.Sala?.Snombre,
            DfechaCreacion = entity.DfechaCreacion
        };
    }
}

