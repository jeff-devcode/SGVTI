using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.Roles;
using SGVTI.Data.Persistence;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Roles;

public interface IRolService
{
    Task<IEnumerable<RolResponseDto>> GetAllAsync();
    Task<RolResponseDto?> GetByIdAsync(int id);
    Task<RolResponseDto> CreateAsync(RolCreateDto dto);
    Task<RolResponseDto?> UpdateAsync(int id, RolUpdateDto dto);
}

public class RolService : IRolService
{
    private readonly ApplicationDbContext _db;

    public RolService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<RolResponseDto>> GetAllAsync()
    {
        return await _db.Roles
            .AsNoTracking()
            .OrderBy(r => r.Sdescripcion)
            .Select(r => MapToDto(r))
            .ToListAsync();
    }

    public async Task<RolResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Roles.AsNoTracking().FirstOrDefaultAsync(r => r.IdRol == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<RolResponseDto> CreateAsync(RolCreateDto dto)
    {
        var entity = new Rol
        {
            Sdescripcion = dto.Sdescripcion.Trim(),
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Roles.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<RolResponseDto?> UpdateAsync(int id, RolUpdateDto dto)
    {
        var entity = await _db.Roles.FindAsync(id);
        if (entity is null) return null;

        entity.Sdescripcion = dto.Sdescripcion.Trim();
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static RolResponseDto MapToDto(Rol r) => new()
    {
        IdRol = r.IdRol,
        Sdescripcion = r.Sdescripcion,
        Benabled = r.Benabled,
        DfechaCreacion = r.DfechaCreacion
    };
}

