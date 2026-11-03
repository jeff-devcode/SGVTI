using SGVTI.Data;
using SGVTI.Repositories.Interfaces;

namespace SGVTI.Repositories.Implementations;

public class UnitOfWork : IUnitOfWork
{
    private readonly SgvtiDbContext _context;
    private IVisitanteRepository? _visitanteRepository;
    private ITurnoAtencionRepository? _turnoAtencionRepository;
    private bool _disposed;

    public UnitOfWork(SgvtiDbContext context)
    {
        _context = context ?? throw new ArgumentNullException(nameof(context));
    }

    public IVisitanteRepository Visitantes =>
        _visitanteRepository ??= new VisitanteRepository(_context);

    public ITurnoAtencionRepository Turnos =>
        _turnoAtencionRepository ??= new TurnoAtencionRepository(_context);

    public async Task<int> CompleteAsync(CancellationToken cancellationToken = default)
    {
        return await _context.SaveChangesAsync(cancellationToken);
    }

    public void Dispose()
    {
        Dispose(true);
        GC.SuppressFinalize(this);
    }

    protected virtual void Dispose(bool disposing)
    {
        if (!_disposed)
        {
            if (disposing)
            {
                _context.Dispose();
            }
            _disposed = true;
        }
    }
}

