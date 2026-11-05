using Microsoft.EntityFrameworkCore;
using SGVTI.Data;
using SGVTI.DTOs.Postgres;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Services.Postgres.Implementations;

public class TipoAtencionPgService : ITipoAtencionPgService
{
    private readonly SgvtiPostgresDbContext _db;

    public TipoAtencionPgService(SgvtiPostgresDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<PgTipoAtencionResponseDto>> GetAllAsync(bool soloActivos = true)
    {
        var query = _db.TiposAtencion.AsNoTracking().Include(t => t.Sala);
        IQueryable<TipoAtencion> filtrado = soloActivos ? query.Where(t => t.Benabled) : query;

        return await filtrado.OrderBy(t => t.Snombre).Select(t => new PgTipoAtencionResponseDto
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

    public async Task<PgTipoAtencionResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.TiposAtencion.AsNoTracking().Include(t => t.Sala)
            .FirstOrDefaultAsync(t => t.IdTipoAtencion == id);
        return entity is null ? null : new PgTipoAtencionResponseDto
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

    public async Task<PgTipoAtencionResponseDto> CreateAsync(PgTipoAtencionCreateDto dto)
    {
        var entity = new TipoAtencion
        {
            Snombre = dto.Snombre,
            Sdescripcion = dto.Sdescripcion,
            SalaId = dto.SalaId,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.TiposAtencion.Add(entity);
        await _db.SaveChangesAsync();

        await _db.Entry(entity).Reference(e => e.Sala).LoadAsync();
        return new PgTipoAtencionResponseDto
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

    public async Task<PgTipoAtencionResponseDto?> UpdateAsync(int id, PgTipoAtencionUpdateDto dto)
    {
        var entity = await _db.TiposAtencion.Include(t => t.Sala).FirstOrDefaultAsync(t => t.IdTipoAtencion == id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre;
        entity.Sdescripcion = dto.Sdescripcion;
        entity.Benabled = dto.Benabled;
        entity.SalaId = dto.SalaId;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        await _db.Entry(entity).Reference(e => e.Sala).LoadAsync();

        return new PgTipoAtencionResponseDto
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

