using Microsoft.EntityFrameworkCore;
using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de IVisitanteRepository usando EF Core
/// </summary>
public class VisitanteRepository : Repository<Visitante, int>, IVisitanteRepository
{
    public VisitanteRepository(ApplicationDbContext context) : base(context)
    {
    }

    public async Task<IEnumerable<Visitante>> SearchAsync(string? busqueda = null, CancellationToken cancellationToken = default)
    {
        var query = _dbSet.AsNoTracking().Where(v => v.Benabled);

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

        return await query.OrderBy(v => v.SprimerApellido).ToListAsync(cancellationToken);
    }

    public async Task<Visitante?> GetByCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default)
    {
        var nac = nacionalidad.Trim().ToUpper();
        return await _dbSet.AsNoTracking()
            .FirstOrDefaultAsync(v => v.Snacionalidad == nac && v.NcedulaIdent == cedula, cancellationToken);
    }

    public async Task<bool> ExistsCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default)
    {
        var nac = nacionalidad.Trim().ToUpper();
        return await _dbSet.AnyAsync(v => v.Snacionalidad == nac && v.NcedulaIdent == cedula, cancellationToken);
    }
}

