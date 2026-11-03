using SGVTI.Core.Entities;
using SGVTI.Core.Enums;

namespace SGVTI.Repositories.Interfaces;

/// <summary>
/// Contrato de repositorio específico para operaciones de turnos de atención.
/// </summary>
public interface ITurnoAtencionRepository : IRepository<TurnoAtencion>
{
    Task<TurnoAtencion?> GetWithVisitanteAsync(long id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<TurnoAtencion>> GetTurnosDelDiaAsync(DateOnly fecha, string? sala = null, EstadoTurno? estado = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<TurnoAtencion>> GetColaEsperaAsync(string? sala = null, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<TurnoAtencion>> GetTurnosParaPantallaPublicaAsync(int limite = 10, CancellationToken cancellationToken = default);
    Task<int> GetSiguienteNumeroAsync(DateOnly fecha, string sala, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<TurnoAtencion>> GetHistorialPorVisitanteAsync(long visitanteId, CancellationToken cancellationToken = default);
}

