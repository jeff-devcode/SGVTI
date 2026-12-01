using Microsoft.EntityFrameworkCore;
using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de ITipoAtencionRepository usando EF Core
/// </summary>
public class TipoAtencionRepository : Repository<TipoAtencion, int>, ITipoAtencionRepository
{
    public TipoAtencionRepository(ApplicationDbContext context) : base(context)
    {
    }

    public async Task<IEnumerable<TipoAtencion>> GetAllWithSalaAsync(bool soloActivos = true, CancellationToken cancellationToken = default)
    {
        var query = _dbSet.AsNoTracking().Include(t => t.Sala);
        IQueryable<TipoAtencion> filtrado = soloActivos ? query.Where(t => t.Benabled) : query;
        return await filtrado.OrderBy(t => t.Snombre).ToListAsync(cancellationToken);
    }

    public async Task<TipoAtencion?> GetByIdWithSalaAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .FirstOrDefaultAsync(t => t.IdTipoAtencion == id, cancellationToken);
    }
}

