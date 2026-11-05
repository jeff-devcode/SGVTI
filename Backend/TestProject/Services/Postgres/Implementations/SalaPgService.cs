using Microsoft.EntityFrameworkCore;
using SGVTI.Data;
using SGVTI.DTOs.Postgres;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Services.Postgres.Implementations;

public class SalaPgService : ISalaPgService
{
    private readonly SgvtiPostgresDbContext _db;

    public SalaPgService(SgvtiPostgresDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<PgSalaResponseDto>> GetAllAsync(bool soloActivas = true)
    {
        var query = _db.Salas.AsNoTracking();
        if (soloActivas) query = query.Where(s => s.Benabled);
        return await query.OrderBy(s => s.Snombre).Select(s => MapToDto(s)).ToListAsync();
    }

    public async Task<PgSalaResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Salas.AsNoTracking().FirstOrDefaultAsync(s => s.IdSala == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<PgSalaResponseDto> CreateAsync(PgSalaCreateDto dto)
    {
        var entity = new Sala
        {
            Snombre = dto.Snombre,
            Sdescripcion = dto.Sdescripcion,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Salas.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<PgSalaResponseDto?> UpdateAsync(int id, PgSalaUpdateDto dto)
    {
        var entity = await _db.Salas.FindAsync(id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre;
        entity.Sdescripcion = dto.Sdescripcion;
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<bool> DeleteSoftAsync(int id)
    {
        var entity = await _db.Salas.FindAsync(id);
        if (entity is null) return false;

        entity.Benabled = false;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return true;
    }

    private static PgSalaResponseDto MapToDto(Sala s) => new()
    {
        IdSala = s.IdSala,
        Snombre = s.Snombre,
        Sdescripcion = s.Sdescripcion,
        Benabled = s.Benabled,
        DfechaCreacion = s.DfechaCreacion
    };
}

