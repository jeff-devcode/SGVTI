using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.Visitas;
using SGVTI.Data.Persistence;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Visitas;

public interface IVisitaService
{
    Task<VisitaResponseDto?> GetByIdAsync(int id);
    Task<IEnumerable<VisitaResponseDto>> GetByVisitanteAsync(int visitanteId);
    Task<VisitaResponseDto> CreateAsync(VisitaCreateDto dto);
}

public class VisitaService : IVisitaService
{
    private readonly ApplicationDbContext _db;

    public VisitaService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<VisitaResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Visitas.AsNoTracking()
            .Include(v => v.Visitante)
            .Include(v => v.TipoAtencion)
            .Include(v => v.Receptor)
            .FirstOrDefaultAsync(v => v.IdVisita == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<IEnumerable<VisitaResponseDto>> GetByVisitanteAsync(int visitanteId)
    {
        return await _db.Visitas.AsNoTracking()
            .Include(v => v.Visitante)
            .Include(v => v.TipoAtencion)
            .Include(v => v.Receptor)
            .Where(v => v.VisitanteId == visitanteId)
            .OrderByDescending(v => v.DfechaIngreso)
            .Select(v => MapToDto(v))
            .ToListAsync();
    }

    public async Task<VisitaResponseDto> CreateAsync(VisitaCreateDto dto)
    {
        var entity = new Visita
        {
            VisitanteId = dto.VisitanteId,
            TipoAtencionId = dto.TipoAtencionId,
            ReceptorId = dto.ReceptorId,
            DfechaIngreso = DateTime.UtcNow,
            Sobservacion = dto.Sobservacion?.Trim(),
            BingresoEquipo = dto.BingresoEquipo,
            SserialEquipo = dto.SserialEquipo?.Trim(),
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Visitas.Add(entity);
        await _db.SaveChangesAsync();

        await _db.Entry(entity).Reference(e => e.Visitante).LoadAsync();
        await _db.Entry(entity).Reference(e => e.TipoAtencion).LoadAsync();
        await _db.Entry(entity).Reference(e => e.Receptor).LoadAsync();
        return MapToDto(entity);
    }

    private static VisitaResponseDto MapToDto(Visita v) => new()
    {
        IdVisita = v.IdVisita,
        VisitanteId = v.VisitanteId,
        NombreVisitante = v.Visitante?.NombreCompleto ?? string.Empty,
        DocumentoVisitante = v.Visitante?.Documento ?? string.Empty,
        TipoAtencionId = v.TipoAtencionId,
        NombreTipoAtencion = v.TipoAtencion?.Snombre ?? string.Empty,
        ReceptorId = v.ReceptorId,
        NombreReceptor = v.Receptor?.NombreCompleto ?? string.Empty,
        DfechaIngreso = v.DfechaIngreso,
        Sobservacion = v.Sobservacion,
        BingresoEquipo = v.BingresoEquipo,
        SserialEquipo = v.SserialEquipo,
        DfechaCreacion = v.DfechaCreacion
    };
}

