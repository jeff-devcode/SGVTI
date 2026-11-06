using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.Salas;
using SGVTI.Data.Persistence;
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
    private readonly ApplicationDbContext _db;

    public SalaService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<SalaResponseDto>> GetAllAsync(bool soloActivas = true)
    {
        var query = _db.Salas.AsNoTracking();
        if (soloActivas) query = query.Where(s => s.Benabled);
        return await query.OrderBy(s => s.Snombre).Select(s => MapToDto(s)).ToListAsync();
    }

    public async Task<SalaResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Salas.AsNoTracking().FirstOrDefaultAsync(s => s.IdSala == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<SalaResponseDto> CreateAsync(SalaCreateDto dto)
    {
        var entity = new Sala
        {
            Snombre = dto.Snombre.Trim(),
            Sdescripcion = dto.Sdescripcion?.Trim(),
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Salas.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<SalaResponseDto?> UpdateAsync(int id, SalaUpdateDto dto)
    {
        var entity = await _db.Salas.FindAsync(id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre.Trim();
        entity.Sdescripcion = dto.Sdescripcion?.Trim();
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

    private static SalaResponseDto MapToDto(Sala s) => new()
    {
        IdSala = s.IdSala,
        Snombre = s.Snombre,
        Sdescripcion = s.Sdescripcion,
        Benabled = s.Benabled,
        DfechaCreacion = s.DfechaCreacion
    };
}

