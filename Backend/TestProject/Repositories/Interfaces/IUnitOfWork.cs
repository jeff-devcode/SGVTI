namespace SGVTI.Repositories.Interfaces;

/// <summary>
/// Contrato de Unit of Work para coordinar transacciones y cambios atómicos en los repositorios.
/// </summary>
public interface IUnitOfWork : IDisposable
{
    IVisitanteRepository Visitantes { get; }
    ITurnoAtencionRepository Turnos { get; }
    Task<int> CompleteAsync(CancellationToken cancellationToken = default);
}

