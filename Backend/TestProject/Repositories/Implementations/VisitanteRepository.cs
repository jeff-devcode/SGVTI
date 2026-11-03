using Microsoft.EntityFrameworkCore;
using SGVTI.Core.Entities;
using SGVTI.Data;
using SGVTI.Repositories.Interfaces;

namespace SGVTI.Repositories.Implementations;

public class VisitanteRepository : Repository<Visitante>, IVisitanteRepository
{
    public VisitanteRepository(SgvtiDbContext context) : base(context)
    {
    }

    public async Task<Visitante?> GetByDocumentoAsync(string documento, CancellationToken cancellationToken = default)
    {
        var cleanDoc = documento.Trim().ToUpperInvariant();
        return await _dbSet
            .Include(v => v.Turnos)
            .FirstOrDefaultAsync(v => v.Documento.ToUpper() == cleanDoc, cancellationToken);
    }

    public async Task<Visitante?> GetWithTurnosAsync(long id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(v => v.Turnos.OrderByDescending(t => t.FechaCreacion))
            .FirstOrDefaultAsync(v => v.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<Visitante>> SearchAsync(string searchTerm, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(searchTerm))
        {
            return await GetAllAsync(cancellationToken);
        }

        var term = searchTerm.Trim().ToLower();

        return await _dbSet
            .AsNoTracking()
            .Where(v => v.Documento.ToLower().Contains(term)
                     || v.Nombres.ToLower().Contains(term)
                     || v.Apellidos.ToLower().Contains(term))
            .OrderByDescending(v => v.FechaCreacion)
            .ToListAsync(cancellationToken);
    }
}

