using Microsoft.EntityFrameworkCore;
using SGVTI.Core.Entities;
using SGVTI.Core.Enums;
using SGVTI.Data;
using SGVTI.Repositories.Interfaces;

namespace SGVTI.Repositories.Implementations;

public class TurnoAtencionRepository : Repository<TurnoAtencion>, ITurnoAtencionRepository
{
    public TurnoAtencionRepository(SgvtiDbContext context) : base(context)
    {
    }

    public async Task<TurnoAtencion?> GetWithVisitanteAsync(long id, CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .Include(t => t.Visitante)
            .FirstOrDefaultAsync(t => t.Id == id, cancellationToken);
    }

    public async Task<IReadOnlyList<TurnoAtencion>> GetTurnosDelDiaAsync(
        DateOnly fecha,
        string? sala = null,
        EstadoTurno? estado = null,
        CancellationToken cancellationToken = default)
    {
        var query = _dbSet
            .Include(t => t.Visitante)
            .AsNoTracking()
            .Where(t => t.FechaTurno == fecha);

        if (!string.IsNullOrWhiteSpace(sala))
        {
            var cleanSala = sala.Trim().ToLower();
            query = query.Where(t => t.Sala.ToLower().Contains(cleanSala));
        }

        if (estado.HasValue)
        {
            query = query.Where(t => t.Estado == estado.Value);
        }

        return await query
            .OrderBy(t => t.Numero)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TurnoAtencion>> GetColaEsperaAsync(
        string? sala = null,
        CancellationToken cancellationToken = default)
    {
        var hoy = DateOnly.FromDateTime(DateTime.UtcNow);

        var query = _dbSet
            .Include(t => t.Visitante)
            .AsNoTracking()
            .Where(t => t.FechaTurno == hoy && t.Estado == EstadoTurno.EnEspera);

        if (!string.IsNullOrWhiteSpace(sala))
        {
            var cleanSala = sala.Trim().ToLower();
            query = query.Where(t => t.Sala.ToLower().Contains(cleanSala));
        }

        // Prioridad descendente primero (casos preferenciales), luego orden de llegada / número
        return await query
            .OrderByDescending(t => t.Prioridad)
            .ThenBy(t => t.Numero)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<TurnoAtencion>> GetTurnosParaPantallaPublicaAsync(
        int limite = 10,
        CancellationToken cancellationToken = default)
    {
        var hoy = DateOnly.FromDateTime(DateTime.UtcNow);

        // Turnos llamados recientemente o en atención durante la jornada
        return await _dbSet
            .AsNoTracking()
            .Where(t => t.FechaTurno == hoy && (t.Estado == EstadoTurno.Llamado || t.Estado == EstadoTurno.EnAtencion))
            .OrderByDescending(t => t.HoraLlamado ?? t.FechaCreacion)
            .Take(limite)
            .ToListAsync(cancellationToken);
    }

    public async Task<int> GetSiguienteNumeroAsync(
        DateOnly fecha,
        string sala,
        CancellationToken cancellationToken = default)
    {
        var maxNumero = await _dbSet
            .Where(t => t.FechaTurno == fecha && t.Sala == sala)
            .Select(t => (int?)t.Numero)
            .MaxAsync(cancellationToken);

        return (maxNumero ?? 0) + 1;
    }

    public async Task<IReadOnlyList<TurnoAtencion>> GetHistorialPorVisitanteAsync(
        long visitanteId,
        CancellationToken cancellationToken = default)
    {
        return await _dbSet
            .AsNoTracking()
            .Where(t => t.VisitanteId == visitanteId)
            .OrderByDescending(t => t.FechaCreacion)
            .ToListAsync(cancellationToken);
    }
}

