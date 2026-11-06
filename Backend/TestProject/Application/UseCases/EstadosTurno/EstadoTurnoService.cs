using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.EstadosTurno;
using SGVTI.Data.Persistence;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.EstadosTurno;

public interface IEstadoTurnoService
{
    Task<IEnumerable<EstadoTurnoResponseDto>> GetAllAsync();
    Task<EstadoTurnoResponseDto?> GetByIdAsync(int id);
    Task<EstadoTurnoResponseDto> CreateAsync(EstadoTurnoCreateDto dto);
    Task<EstadoTurnoResponseDto?> UpdateAsync(int id, EstadoTurnoUpdateDto dto);
}

public class EstadoTurnoService : IEstadoTurnoService
{
    private readonly ApplicationDbContext _db;

    public EstadoTurnoService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<EstadoTurnoResponseDto>> GetAllAsync()
    {
        return await _db.EstadosTurno
            .AsNoTracking()
            .OrderBy(e => e.Snombre)
            .Select(e => MapToDto(e))
            .ToListAsync();
    }

    public async Task<EstadoTurnoResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.EstadosTurno.AsNoTracking().FirstOrDefaultAsync(e => e.IdEstadoTurno == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<EstadoTurnoResponseDto> CreateAsync(EstadoTurnoCreateDto dto)
    {
        var entity = new EstadoTurno
        {
            Snombre = dto.Snombre.Trim(),
            Sdescripcion = dto.Sdescripcion.Trim(),
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.EstadosTurno.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<EstadoTurnoResponseDto?> UpdateAsync(int id, EstadoTurnoUpdateDto dto)
    {
        var entity = await _db.EstadosTurno.FindAsync(id);
        if (entity is null) return null;

        entity.Snombre = dto.Snombre.Trim();
        entity.Sdescripcion = dto.Sdescripcion.Trim();
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static EstadoTurnoResponseDto MapToDto(EstadoTurno e) => new()
    {
        IdEstadoTurno = e.IdEstadoTurno,
        Snombre = e.Snombre,
        Sdescripcion = e.Sdescripcion,
        Benabled = e.Benabled,
        DfechaCreacion = e.DfechaCreacion
    };
}

