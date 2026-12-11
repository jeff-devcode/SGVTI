using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Turnos
/// </summary>
public interface ITurnoRepository : IRepository<Turno, int>
{
    Task<IEnumerable<Turno>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado, int? funcionarioId = null, CancellationToken cancellationToken = default);
    Task<IEnumerable<Turno>> GetColaEsperaAsync(int? salaId, CancellationToken cancellationToken = default);
    Task<IEnumerable<Turno>> GetPantallaPublicaAsync(int limite = 20, CancellationToken cancellationToken = default);
    Task<(int Total, int EnEspera, int Llamados, int Atendidos, int EnAtencion, int NoPresentados, int Transferidos, Dictionary<string, int> PorSala)> GetResumenDiarioAsync(DateTime? fecha, CancellationToken cancellationToken = default);
    Task<Turno?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default);
    Task<int> GetSiguienteNumeroAsync(int salaId, DateTime fecha, CancellationToken cancellationToken = default);

    /// <summary>
    /// Devuelve el turno activo (EnEspera, Llamado o EnAtencion) del visitante
    /// para el día indicado, o null si no tiene ninguno.
    /// </summary>
    Task<Turno?> GetTurnoActivoPorVisitanteAsync(int visitanteId, DateTime fecha, CancellationToken cancellationToken = default);

    /// <summary>
    /// Devuelve el turno que el funcionario tiene actualmente en Llamado o EnAtencion
    /// para el día indicado, o null si no tiene ninguno.
    /// </summary>
    Task<Turno?> GetTurnoActivoPorFuncionarioAsync(int funcionarioId, DateTime fecha, CancellationToken cancellationToken = default);

    /// <summary>
    /// Devuelve el primer turno EnEspera de la sala, respetando prioridad y orden de llegada.
    /// </summary>
    Task<Turno?> GetSiguienteEnEsperaAsync(int salaId, DateTime fecha, CancellationToken cancellationToken = default);

    /// <summary>
    /// Indica si la sala tiene turnos del día en estado Llamado o EnAtencion.
    /// Se usa para impedir inhabilitar una sala con atención en curso.
    /// </summary>
    Task<bool> TieneTurnosActivosEnSalaAsync(int salaId, CancellationToken cancellationToken = default);

    /// <summary>
    /// Intenta cambiar el estado de un turno solo si su estado actual está en
    /// <paramref name="estadosEsperados"/>. Devuelve true si la actualización fue atómica y exitosa.
    /// </summary>
    Task<bool> TryCambiarEstadoAsync(
        int id,
        string[] estadosEsperados,
        string nuevoEstado,
        int? funcionarioId,
        DateTime? fechaLlamado = null,
        DateTime? fechaInicioAtencion = null,
        DateTime? fechaFinalizado = null,
        string? motivo = null,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Reasigna el funcionario de un turno solo si su estado actual está en
    /// <paramref name="estadosEsperados"/>. Devuelve true si la actualización fue atómica y exitosa.
    /// </summary>
    Task<bool> TryReasignarFuncionarioAsync(
        int id,
        string[] estadosEsperados,
        int funcionarioId,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Obtiene un turno con sus relaciones sin dejarlo rastreado por el contexto.
    /// </summary>
    Task<Turno?> GetByIdNoTrackingAsync(int id, CancellationToken cancellationToken = default);

    Task AddHistorialAsync(HistorialTurno historial, CancellationToken cancellationToken = default);
}

