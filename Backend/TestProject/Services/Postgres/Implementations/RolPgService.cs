using Microsoft.EntityFrameworkCore;
using SGVTI.Data;
using SGVTI.DTOs.Postgres;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Services.Postgres.Implementations;

public class RolPgService : IRolPgService
{
    private readonly SgvtiPostgresDbContext _db;

    public RolPgService(SgvtiPostgresDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<PgRolResponseDto>> GetAllAsync()
    {
        return await _db.Roles
            .AsNoTracking()
            .OrderBy(r => r.Sdescripcion)
            .Select(r => MapToDto(r))
            .ToListAsync();
    }

    public async Task<PgRolResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Roles.AsNoTracking().FirstOrDefaultAsync(r => r.IdRol == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<PgRolResponseDto> CreateAsync(PgRolCreateDto dto)
    {
        var entity = new Rol
        {
            Sdescripcion = dto.Sdescripcion,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Roles.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<PgRolResponseDto?> UpdateAsync(int id, PgRolUpdateDto dto)
    {
        var entity = await _db.Roles.FindAsync(id);
        if (entity is null) return null;

        entity.Sdescripcion = dto.Sdescripcion;
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static PgRolResponseDto MapToDto(Rol r) => new()
    {
        IdRol = r.IdRol,
        Sdescripcion = r.Sdescripcion,
        Benabled = r.Benabled,
        DfechaCreacion = r.DfechaCreacion
    };
}

