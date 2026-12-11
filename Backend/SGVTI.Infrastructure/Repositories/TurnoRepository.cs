using Microsoft.EntityFrameworkCore;
using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de ITurnoRepository usando EF Core
/// </summary>
public class TurnoRepository : Repository<Turno, int>, ITurnoRepository
{
    /// <summary>
    /// Estados que impiden generar un nuevo turno al mismo visitante.
    /// Se contemplan ambas variantes usadas en los datos históricos.
    /// </summary>
    private static readonly string[] EstadosActivos =
    {
        "EnEspera", "EN_ESPERA",
        "Llamado", "LLAMADO",
        "EnAtencion", "EN_ATENCION"
    };

    /// <summary>
    /// Estados que cuentan como un turno activo asignado a un agente.
    /// </summary>
    private static readonly string[] EstadosActivosAgente =
    {
        "Llamado", "LLAMADO",
        "EnAtencion", "EN_ATENCION"
    };

    public TurnoRepository(ApplicationDbContext context) : base(context)
    {
    }

    /// <summary>
    /// Completa la cantidad de llamados de cada turno consultando el historial.
    /// Se hace en una sola consulta agrupada para evitar N+1.
    /// </summary>
    private async Task CargarCantidadLlamadosAsync(
        IReadOnlyCollection<Turno> turnos,
        CancellationToken cancellationToken)
    {
        if (turnos.Count == 0) return;

        var ids = turnos.Select(t => t.IdTurno).ToList();
        var conteos = await _context.HistorialTurnos
            .AsNoTracking()
            .Where(h => ids.Contains(h.TurnoId) &&
                (h.Saccion == "LLAMADO" || h.Saccion == "Llamado"))
            .GroupBy(h => h.TurnoId)
            .Select(g => new { TurnoId = g.Key, Cantidad = g.Count() })
            .ToDictionaryAsync(x => x.TurnoId, x => x.Cantidad, cancellationToken);

        foreach (var turno in turnos)
        {
            turno.CantidadLlamados = conteos.TryGetValue(turno.IdTurno, out var cantidad)
                ? cantidad
                : 0;
        }
    }

    public async Task<IEnumerable<Turno>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado, int? funcionarioId = null, CancellationToken cancellationToken = default)
    {
        var dia = (fecha ?? CaracasTime.Hoy).Date;
        var inicioDia = dia;
        var finDia = dia.AddDays(1);

        var query = _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Funcionario)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Include(t => t.Visita).ThenInclude(v => v.TipoAtencion)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia);

        // El funcionario necesita ver los turnos de su sala y, además, los que
        // le fueron reasignados desde otra sala.
        if (salaId.HasValue && funcionarioId.HasValue)
        {
            query = query.Where(t => t.SalaId == salaId.Value || t.FuncionarioId == funcionarioId.Value);
        }
        else if (salaId.HasValue)
        {
            query = query.Where(t => t.SalaId == salaId.Value);
        }
        else if (funcionarioId.HasValue)
        {
            query = query.Where(t => t.FuncionarioId == funcionarioId.Value);
        }

        if (!string.IsNullOrWhiteSpace(estado))
            query = query.Where(t => t.Estado == estado);

        var turnos = await query.OrderBy(t => t.DfechaCreadoEn).ToListAsync(cancellationToken);
        await CargarCantidadLlamadosAsync(turnos, cancellationToken);
        return turnos;
    }

    public async Task<IEnumerable<Turno>> GetColaEsperaAsync(int? salaId, CancellationToken cancellationToken = default)
    {
        var dia = CaracasTime.Hoy;
        var inicioDia = dia;
        var finDia = dia.AddDays(1);

        var query = _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Include(t => t.Visita).ThenInclude(v => v.TipoAtencion)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            // Solo los turnos que siguen en espera; los Llamado/EnAtencion ya se atienden.
            .Where(t => t.Estado == "EnEspera" || t.Estado == "EN_ESPERA");

        if (salaId.HasValue)
            query = query.Where(t => t.SalaId == salaId.Value);

        var turnos = await query
            .OrderByDescending(t => t.Sprioridad == "Prioritario" || t.Sprioridad == "PRIORITARIO" ||
                t.Sprioridad == "Preferencial" || t.Sprioridad == "PREFERENCIAL")
            .ThenBy(t => t.DfechaCreadoEn)
            .ToListAsync(cancellationToken);

        await CargarCantidadLlamadosAsync(turnos, cancellationToken);
        return turnos;
    }

    public async Task<IEnumerable<Turno>> GetPantallaPublicaAsync(int limite = 20, CancellationToken cancellationToken = default)
    {
        var dia = CaracasTime.Hoy;
        var inicioDia = dia;
        var finDia = dia.AddDays(1);

        return await _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Funcionario)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .Where(t => t.Estado == "Llamado" || t.Estado == "LLAMADO")
            .OrderByDescending(t => t.DfechaActualizacion ?? t.DfechaCreadoEn)
            .Take(limite)
            .ToListAsync(cancellationToken);
    }

    public async Task<(int Total, int EnEspera, int Llamados, int Atendidos, int EnAtencion, int NoPresentados, int Transferidos, Dictionary<string, int> PorSala)> GetResumenDiarioAsync(DateTime? fecha, CancellationToken cancellationToken = default)
    {
        var dia = (fecha ?? CaracasTime.Hoy).Date;
        var inicioDia = dia;
        var finDia = dia.AddDays(1);

        var turnos = await _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .ToListAsync(cancellationToken);

        var total = turnos.Count;
        var enEspera = turnos.Count(t => t.Estado == "EN_ESPERA" || t.Estado == "EnEspera");
        var llamados = turnos.Count(t => t.Estado == "LLAMADO" || t.Estado == "Llamado");
        var atendidos = turnos.Count(t => t.Estado == "ATENDIDO" || t.Estado == "Atendido");
        var enAtencion = turnos.Count(t => t.Estado == "EN_ATENCION" || t.Estado == "EnAtencion");
        var noPresentados = turnos.Count(t => t.Estado == "NO_PRESENTADO" || t.Estado == "NoPresentado");
        var transferidos = turnos.Count(t => t.Estado == "TRANSFERIDO" || t.Estado == "Transferido");

        var porSala = turnos
            .GroupBy(t => t.Sala.Snombre)
            .ToDictionary(g => g.Key, g => g.Count());

        return (total, enEspera, llamados, atendidos, enAtencion, noPresentados, transferidos, porSala);
    }

    public async Task<Turno?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default)
    {
        var turno = await _dbSet
            .Include(t => t.Sala)
            .Include(t => t.Funcionario)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Include(t => t.Visita).ThenInclude(v => v.TipoAtencion)
            .Include(t => t.HistorialTurnos)
            .FirstOrDefaultAsync(t => t.IdTurno == id, cancellationToken);

        if (turno is not null)
        {
            turno.CantidadLlamados = turno.HistorialTurnos.Count(h =>
                h.Saccion == "LLAMADO" || h.Saccion == "Llamado");
        }

        return turno;
    }

    public async Task<int> GetSiguienteNumeroAsync(int salaId, DateTime fecha, CancellationToken cancellationToken = default)
    {
        var inicioDia = fecha.Date;
        var finDia = inicioDia.AddDays(1);

        var ultimoNumero = await _dbSet
            .Where(t => t.SalaId == salaId && t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .MaxAsync(t => (int?)t.Nnumero, cancellationToken) ?? 0;

        return ultimoNumero + 1;
    }

    public async Task<Turno?> GetTurnoActivoPorVisitanteAsync(int visitanteId, DateTime fecha, CancellationToken cancellationToken = default)
    {
        var inicioDia = fecha.Date;
        var finDia = inicioDia.AddDays(1);

        return await _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Where(t => t.Visita.VisitanteId == visitanteId)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .Where(t => t.Estado != null && EstadosActivos.Contains(t.Estado))
            .OrderByDescending(t => t.DfechaCreadoEn)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<Turno?> GetTurnoActivoPorFuncionarioAsync(int funcionarioId, DateTime fecha, CancellationToken cancellationToken = default)
    {
        var inicioDia = fecha.Date;
        var finDia = inicioDia.AddDays(1);

        return await _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Where(t => t.FuncionarioId == funcionarioId)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .Where(t => t.Estado != null && EstadosActivosAgente.Contains(t.Estado))
            .OrderByDescending(t => t.DfechaCreadoEn)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<Turno?> GetSiguienteEnEsperaAsync(int salaId, DateTime fecha, CancellationToken cancellationToken = default)
    {
        var inicioDia = fecha.Date;
        var finDia = inicioDia.AddDays(1);

        return await _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Include(t => t.Visita).ThenInclude(v => v.TipoAtencion)
            .Where(t => t.SalaId == salaId)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .Where(t => t.Estado == "EnEspera" || t.Estado == "EN_ESPERA")
            .OrderByDescending(t =>
                t.Sprioridad == "Prioritario" || t.Sprioridad == "PRIORITARIO" ||
                t.Sprioridad == "Preferencial" || t.Sprioridad == "PREFERENCIAL")
            .ThenBy(t => t.DfechaCreadoEn)
            .ThenBy(t => t.Nnumero)
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<bool> TieneTurnosActivosEnSalaAsync(int salaId, CancellationToken cancellationToken = default)
    {
        var dia = CaracasTime.Hoy.Date;
        var finDia = dia.AddDays(1);

        return await _dbSet.AsNoTracking()
            .AnyAsync(t =>
                t.SalaId == salaId &&
                t.DfechaCreadoEn >= dia &&
                t.DfechaCreadoEn < finDia &&
                t.Estado != null &&
                EstadosActivosAgente.Contains(t.Estado),
                cancellationToken);
    }

    public async Task<bool> TryCambiarEstadoAsync(
        int id,
        string[] estadosEsperados,
        string nuevoEstado,
        int? funcionarioId,
        DateTime? fechaLlamado = null,
        DateTime? fechaInicioAtencion = null,
        DateTime? fechaFinalizado = null,
        string? motivo = null,
        CancellationToken cancellationToken = default)
    {
        // ExecuteUpdateAsync no pasa por el interceptor de SaveChanges, por eso
        // las marcas UTC se convierten aquí a hora de pared de Caracas antes de
        // persistirlas (las columnas son timestamp without time zone).
        var ahora = CaracasTime.Ahora;
        var llamadoCaracas = fechaLlamado.HasValue ? CaracasTime.ACaracas(fechaLlamado.Value) : (DateTime?)null;
        var inicioCaracas = fechaInicioAtencion.HasValue ? CaracasTime.ACaracas(fechaInicioAtencion.Value) : (DateTime?)null;
        var finCaracas = fechaFinalizado.HasValue ? CaracasTime.ACaracas(fechaFinalizado.Value) : (DateTime?)null;

        var afectados = await _dbSet
            .Where(t => t.IdTurno == id &&
                        t.Estado != null &&
                        estadosEsperados.Contains(t.Estado))
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.Estado, nuevoEstado)
                .SetProperty(t => t.FuncionarioId, t => funcionarioId ?? t.FuncionarioId)
                .SetProperty(t => t.DfechaLlamadoEn, t => llamadoCaracas ?? t.DfechaLlamadoEn)
                .SetProperty(t => t.DfechaInicioAtencionEn, t => inicioCaracas ?? t.DfechaInicioAtencionEn)
                .SetProperty(t => t.DfechaFinalizadoEn, t => finCaracas ?? t.DfechaFinalizadoEn)
                .SetProperty(t => t.SmotivoCammbio, t => motivo ?? t.SmotivoCammbio)
                .SetProperty(t => t.DfechaActualizacion, ahora),
                cancellationToken);

        return afectados == 1;
    }

    public async Task<bool> TryReasignarFuncionarioAsync(
        int id,
        string[] estadosEsperados,
        int funcionarioId,
        CancellationToken cancellationToken = default)
    {
        var ahora = CaracasTime.Ahora;

        var afectados = await _dbSet
            .Where(t => t.IdTurno == id &&
                        t.Estado != null &&
                        estadosEsperados.Contains(t.Estado))
            .ExecuteUpdateAsync(s => s
                .SetProperty(t => t.FuncionarioId, funcionarioId)
                .SetProperty(t => t.DfechaActualizacion, ahora),
                cancellationToken);

        return afectados == 1;
    }

    public async Task<Turno?> GetByIdNoTrackingAsync(int id, CancellationToken cancellationToken = default)
    {
        var turno = await _dbSet.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Funcionario)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Include(t => t.Visita).ThenInclude(v => v.TipoAtencion)
            .FirstOrDefaultAsync(t => t.IdTurno == id, cancellationToken);

        if (turno is not null)
            await CargarCantidadLlamadosAsync(new[] { turno }, cancellationToken);

        return turno;
    }

    public async Task AddHistorialAsync(HistorialTurno historial, CancellationToken cancellationToken = default)
    {
        await _context.HistorialTurnos.AddAsync(historial, cancellationToken);
    }
}
