using Microsoft.EntityFrameworkCore;
using SGVTI.Data;
using SGVTI.DTOs.Postgres;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Services.Postgres.Implementations;

public class VisitantePgService : IVisitantePgService
{
    private readonly SgvtiPostgresDbContext _db;

    public VisitantePgService(SgvtiPostgresDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<PgVisitanteResponseDto>> GetAllAsync(string? busqueda = null)
    {
        var query = _db.Visitantes.AsNoTracking().Where(v => v.Benabled);

        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            var trimmed = busqueda.Trim();
            var pattern = $"%{trimmed}%";
            bool esNumero = int.TryParse(trimmed, out int cedula);

            query = query.Where(v =>
                EF.Functions.ILike(v.SprimerNombre, pattern) ||
                EF.Functions.ILike(v.SprimerApellido, pattern) ||
                (v.SsegundoNombre != null && EF.Functions.ILike(v.SsegundoNombre, pattern)) ||
                (v.SsegundoApellido != null && EF.Functions.ILike(v.SsegundoApellido, pattern)) ||
                (esNumero && v.NcedulaIdent == cedula)
            );
        }

        return await query.OrderBy(v => v.SprimerApellido).Select(v => MapToDto(v)).ToListAsync();
    }

    public async Task<PgVisitanteResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Visitantes.AsNoTracking().FirstOrDefaultAsync(v => v.IdVisitante == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<PgVisitanteResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula)
    {
        var entity = await _db.Visitantes.AsNoTracking()
            .FirstOrDefaultAsync(v => v.Snacionalidad == nacionalidad && v.NcedulaIdent == cedula);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<PgVisitanteResponseDto> CreateAsync(PgVisitanteCreateDto dto)
    {
        // Verificar unicidad de cédula
        var existe = await _db.Visitantes.AnyAsync(v => v.Snacionalidad == dto.Snacionalidad && v.NcedulaIdent == dto.NcedulaIdent);
        if (existe)
            throw new InvalidOperationException($"Ya existe un visitante con cédula {dto.Snacionalidad}-{dto.NcedulaIdent}.");

        var entity = new Visitante
        {
            Snacionalidad = dto.Snacionalidad,
            NcedulaIdent = dto.NcedulaIdent,
            SprimerNombre = dto.SprimerNombre,
            SsegundoNombre = dto.SsegundoNombre,
            SprimerApellido = dto.SprimerApellido,
            SsegundoApellido = dto.SsegundoApellido,
            NnumeroTelfmovil = dto.NnumeroTelfmovil,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Visitantes.Add(entity);
        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    public async Task<PgVisitanteResponseDto?> UpdateAsync(int id, PgVisitanteUpdateDto dto)
    {
        var entity = await _db.Visitantes.FindAsync(id);
        if (entity is null) return null;

        entity.SprimerNombre = dto.SprimerNombre;
        entity.SsegundoNombre = dto.SsegundoNombre;
        entity.SprimerApellido = dto.SprimerApellido;
        entity.SsegundoApellido = dto.SsegundoApellido;
        entity.NnumeroTelfmovil = dto.NnumeroTelfmovil;
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToDto(entity);
    }

    private static PgVisitanteResponseDto MapToDto(Visitante v) => new()
    {
        IdVisitante = v.IdVisitante,
        Snacionalidad = v.Snacionalidad,
        NcedulaIdent = v.NcedulaIdent,
        Documento = v.Documento,
        SprimerNombre = v.SprimerNombre,
        SsegundoNombre = v.SsegundoNombre,
        SprimerApellido = v.SprimerApellido,
        SsegundoApellido = v.SsegundoApellido,
        NombreCompleto = v.NombreCompleto,
        NnumeroTelfmovil = v.NnumeroTelfmovil,
        Benabled = v.Benabled,
        DfechaCreacion = v.DfechaCreacion
    };
}

