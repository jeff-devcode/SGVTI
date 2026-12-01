namespace SGVTI.Application.Abstractions;

/// <summary>
/// Puerto para delimitar transacciones de base de datos desde los casos de uso
/// sin acoplarlos a Entity Framework Core.
/// </summary>
public interface ITransactionManager
{
    Task<ITransactionScope> BeginTransactionAsync(CancellationToken cancellationToken = default);
}

public interface ITransactionScope : IAsyncDisposable
{
    Task CommitAsync(CancellationToken cancellationToken = default);
}
