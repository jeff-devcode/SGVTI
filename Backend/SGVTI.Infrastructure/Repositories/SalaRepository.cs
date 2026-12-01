using Microsoft.EntityFrameworkCore;
using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de ISalaRepository usando EF Core
/// </summary>
public class SalaRepository : Repository<Sala, int>, ISalaRepository
{
    public SalaRepository(ApplicationDbContext context) : base(context)
    {
    }

    public async Task<IEnumerable<Sala>> GetAllAsync(bool soloActivas = true, CancellationToken cancellationToken = default)
    {
        var query = _dbSet.AsNoTracking();
        if (soloActivas)
            query = query.Where(s => s.Benabled);

        return await query.OrderBy(s => s.Snombre).ToListAsync(cancellationToken);
    }
}

