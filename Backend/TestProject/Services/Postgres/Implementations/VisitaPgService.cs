using Microsoft.EntityFrameworkCore;
using SGVTI.Data;
using SGVTI.DTOs.Postgres;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Services.Postgres.Implementations;

public class VisitaPgService : IVisitaPgService
{
    private readonly SgvtiPostgresDbContext _db;

    public VisitaPgService(SgvtiPostgresDbContext db)
    {
        _db = db;
    }

    public async Task<PgVisitaResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Visitas.AsNoTracking()
            .Include(v => v.Visitante)
            .Include(v => v.TipoAtencion)
            .Include(v => v.Receptor)
            .FirstOrDefaultAsync(v => v.IdVisita == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<IEnumerable<PgVisitaResponseDto>> GetByVisitanteAsync(int visitanteId)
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

    public async Task<PgVisitaResponseDto> CreateAsync(PgVisitaCreateDto dto)
    {
        var entity = new Visita
        {
            VisitanteId = dto.VisitanteId,
            TipoAtencionId = dto.TipoAtencionId,
            ReceptorId = dto.ReceptorId,
            DfechaIngreso = DateTime.UtcNow,
            Sobservacion = dto.Sobservacion,
            BingresoEquipo = dto.BingresoEquipo,
            SserialEquipo = dto.SserialEquipo,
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

    private static PgVisitaResponseDto MapToDto(Visita v) => new()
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

