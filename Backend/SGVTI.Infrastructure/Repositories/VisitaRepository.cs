using Microsoft.EntityFrameworkCore;
using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de IVisitaRepository usando EF Core
/// </summary>
public class VisitaRepository : Repository<Visita, int>, IVisitaRepository
{
    public VisitaRepository(ApplicationDbContext context) : base(context)
    {
    }

    public async Task<Visita?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.AsNoTracking()
            .Include(v => v.Visitante)
            .Include(v => v.TipoAtencion)
            .Include(v => v.Receptor)
            .FirstOrDefaultAsync(v => v.IdVisita == id, cancellationToken);
    }

    public async Task<IEnumerable<Visita>> GetByVisitanteAsync(int visitanteId, CancellationToken cancellationToken = default)
    {
        return await _dbSet.AsNoTracking()
            .Include(v => v.Visitante)
            .Include(v => v.TipoAtencion)
            .Include(v => v.Receptor)
            .Where(v => v.VisitanteId == visitanteId)
            .OrderByDescending(v => v.DfechaIngreso)
            .ToListAsync(cancellationToken);
    }
}

