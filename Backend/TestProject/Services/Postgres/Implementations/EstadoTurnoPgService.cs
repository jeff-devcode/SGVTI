using Microsoft.EntityFrameworkCore;
using SGVTI.Data;
using SGVTI.DTOs.Postgres;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Services.Postgres.Implementations;

public class EstadoTurnoPgService : IEstadoTurnoPgService
{
    private readonly SgvtiPostgresDbContext _db;

    public EstadoTurnoPgService(SgvtiPostgresDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<PgEstadoTurnoResponseDto>> GetAllAsync()
    {
        return await _db.EstadosTurno
            .AsNoTracking()
            .OrderBy(e => e.Snombre)
            .Select(e => MapToDto(e))
            .ToListAsync();
    }

    public async Task<PgEstadoTurnoResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.EstadosTurno.AsNoTracking().FirstOrDefaultAsync(e => e.IdEstadoTurno == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<PgEstadoTurnoResponseDto> CreateAsync(PgEstadoTurnoCreateDto dto)
    {
        var entity = new EstadoTurno
        {
            Snombre = dto.Snombre,
            Sdescripcion = dto.Sdescripcion,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.EstadosTurno.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<PgEstadoTurnoResponseDto?> UpdateAsync(int id, PgEstadoTurnoUpdateDto dto)
    {
        var entity = await _db.EstadosTurno.FindAsync(id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre;
        entity.Sdescripcion = dto.Sdescripcion;
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static PgEstadoTurnoResponseDto MapToDto(EstadoTurno e) => new()
    {
        IdEstadoTurno = e.IdEstadoTurno,
        Snombre = e.Snombre,
        Sdescripcion = e.Sdescripcion,
        Benabled = e.Benabled,
        DfechaCreacion = e.DfechaCreacion
    };
}

