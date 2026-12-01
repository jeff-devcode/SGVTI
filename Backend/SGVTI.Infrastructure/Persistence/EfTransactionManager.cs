using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using SGVTI.Application.Abstractions;

namespace SGVTI.Infrastructure.Persistence;

/// <summary>
/// Adaptador de transacciones sobre el DbContext de EF Core.
/// </summary>
public sealed class EfTransactionManager : ITransactionManager
{
    private readonly ApplicationDbContext _context;

    public EfTransactionManager(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<ITransactionScope> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        return new EfTransactionScope(transaction);
    }

    private sealed class EfTransactionScope : ITransactionScope
    {
        private readonly IDbContextTransaction _transaction;

        public EfTransactionScope(IDbContextTransaction transaction)
        {
            _transaction = transaction;
        }

        public Task CommitAsync(CancellationToken cancellationToken = default)
            => _transaction.CommitAsync(cancellationToken);

        public ValueTask DisposeAsync() => _transaction.DisposeAsync();
    }
}
