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

    public async Task<bool> ExistsByNombreAsync(string nombre, int? excluirId = null, CancellationToken cancellationToken = default)
    {
        var buscado = (nombre ?? string.Empty).Trim().ToLower();
        if (buscado.Length == 0)
        {
            return false;
        }

        var query = _dbSet.AsNoTracking()
            .Where(s => s.Snombre.Trim().ToLower() == buscado);

        if (excluirId.HasValue)
        {
            query = query.Where(s => s.IdSala != excluirId.Value);
        }

        return await query.AnyAsync(cancellationToken);
    }

    public async Task<Sala?> GetByNombreAsync(string nombre, CancellationToken cancellationToken = default)
    {
        var buscado = (nombre ?? string.Empty).Trim().ToLower();
        if (buscado.Length == 0)
        {
            return null;
        }

        return await _dbSet.AsNoTracking()
            .Where(s => s.Snombre.Trim().ToLower() == buscado)
            .OrderByDescending(s => s.Benabled)
            .ThenBy(s => s.IdSala)
            .FirstOrDefaultAsync(cancellationToken);
    }
}

