using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Turnos
/// </summary>
public interface ITurnoRepository : IRepository<Turno, int>
{
    Task<IEnumerable<Turno>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado, CancellationToken cancellationToken = default);
    Task<IEnumerable<Turno>> GetColaEsperaAsync(int? salaId, CancellationToken cancellationToken = default);
    Task<IEnumerable<Turno>> GetPantallaPublicaAsync(int limite = 20, CancellationToken cancellationToken = default);
    Task<(int Total, int EnEspera, int Llamados, int Atendidos, int EnAtencion, int NoPresentados, Dictionary<string, int> PorSala)> GetResumenDiarioAsync(DateTime? fecha, CancellationToken cancellationToken = default);
    Task<Turno?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default);
    Task<int> GetSiguienteNumeroAsync(int salaId, DateTime fecha, CancellationToken cancellationToken = default);

    /// <summary>
    /// Devuelve el turno activo (EnEspera, Llamado o EnAtencion) del visitante
    /// para el día indicado, o null si no tiene ninguno.
    /// </summary>
    Task<Turno?> GetTurnoActivoPorVisitanteAsync(int visitanteId, DateTime fecha, CancellationToken cancellationToken = default);

    Task AddHistorialAsync(HistorialTurno historial, CancellationToken cancellationToken = default);
}

