using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.Turnos;
using SGVTI.Data.Persistence;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Turnos;

public interface ITurnoService
{
    Task<IEnumerable<TurnoResponseDto>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado);
    Task<IEnumerable<TurnoResponseDto>> GetColaEsperaAsync(int? salaId);
    Task<IEnumerable<TurnoPublicoDto>> GetPantallaPublicaAsync(int limite = 20);
    Task<ResumenDiarioDto> GetResumenDiarioAsync(DateTime? fecha);
    Task<TurnoResponseDto?> GetByIdAsync(int id);
    Task<TurnoResponseDto> RegistrarTurnoAsync(TurnoCreateDto dto);
    Task<TurnoResponseDto?> LlamarTurnoAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> IniciarAtencionAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> FinalizarAtencionAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> MarcarNoPresentadoAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> CancelarTurnoAsync(int id, TurnoCambioEstadoDto dto);
}

public class TurnoService : ITurnoService
{
    private readonly ApplicationDbContext _db;

    public TurnoService(ApplicationDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<TurnoResponseDto>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado)
    {
        var dia = (fecha ?? DateTime.UtcNow).Date;
        var inicioDia = dia;
        var finDia = dia.AddDays(1);

        var query = _db.Turnos.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Funcionario)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia);

        if (salaId.HasValue) query = query.Where(t => t.SalaId == salaId.Value);
        if (!string.IsNullOrWhiteSpace(estado)) query = query.Where(t => t.Estado == estado);

        return await query.OrderBy(t => t.DfechaCreadoEn).Select(t => MapToDto(t)).ToListAsync();
    }

    public async Task<IEnumerable<TurnoResponseDto>> GetColaEsperaAsync(int? salaId)
    {
        var query = _db.Turnos.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Funcionario)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Where(t => t.Estado == "EnEspera");

        if (salaId.HasValue) query = query.Where(t => t.SalaId == salaId.Value);

        return await query
            .OrderByDescending(t => t.Sprioridad == "Prioritario")
            .ThenBy(t => t.DfechaCreadoEn)
            .Select(t => MapToDto(t))
            .ToListAsync();
    }

    public async Task<IEnumerable<TurnoPublicoDto>> GetPantallaPublicaAsync(int limite = 20)
    {
        return await _db.Turnos.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .Where(t => t.Estado == "Llamado" || t.Estado == "EnAtencion")
            .OrderByDescending(t => t.DfechaLlamadoEn)
            .Take(limite)
            .Select(t => new TurnoPublicoDto
            {
                Scodigo = t.Scodigo,
                NombreSala = t.Sala.Snombre,
                Estado = t.Estado,
                Sprioridad = t.Sprioridad,
                NombreVisitante = t.Visita.Visitante.SprimerNombre + " " + t.Visita.Visitante.SprimerApellido,
                DfechaLlamadoEn = t.DfechaLlamadoEn
            })
            .ToListAsync();
    }

    public async Task<ResumenDiarioDto> GetResumenDiarioAsync(DateTime? fecha)
    {
        var dia = (fecha ?? DateTime.UtcNow).Date;
        var inicioDia = dia;
        var finDia = dia.AddDays(1);

        var turnos = await _db.Turnos.AsNoTracking()
            .Include(t => t.Sala)
            .Where(t => t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .ToListAsync();

        var porSala = turnos
            .GroupBy(t => t.Sala?.Snombre ?? "Sin Sala")
            .ToDictionary(g => g.Key, g => g.Count());

        return new ResumenDiarioDto
        {
            Fecha = dia,
            TotalTurnos = turnos.Count,
            EnEspera = turnos.Count(t => t.Estado == "EnEspera"),
            Llamados = turnos.Count(t => t.Estado == "Llamado"),
            EnAtencion = turnos.Count(t => t.Estado == "EnAtencion"),
            Atendidos = turnos.Count(t => t.Estado == "Atendido"),
            NoPresentados = turnos.Count(t => t.Estado == "NoPresentado"),
            Cancelados = turnos.Count(t => t.Estado == "Cancelado"),
            Transferidos = turnos.Count(t => t.Estado == "Transferido"),
            TurnosPorSala = porSala
        };
    }

    public async Task<TurnoResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Turnos.AsNoTracking()
            .Include(t => t.Sala)
            .Include(t => t.Funcionario)
            .Include(t => t.Visita).ThenInclude(v => v.Visitante)
            .FirstOrDefaultAsync(t => t.IdTurno == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<TurnoResponseDto> RegistrarTurnoAsync(TurnoCreateDto dto)
    {
        var hoy = DateTime.UtcNow.Date;
        var inicioDia = hoy;
        var finDia = hoy.AddDays(1);

        var ultimoNumero = await _db.Turnos
            .Where(t => t.SalaId == dto.SalaId && t.DfechaCreadoEn >= inicioDia && t.DfechaCreadoEn < finDia)
            .MaxAsync(t => (int?)t.Nnumero) ?? 0;
        var nuevoNumero = ultimoNumero + 1;
        var codigo = $"T-{nuevoNumero:D3}";

        var ahora = DateTime.UtcNow;
        var turno = new Turno
        {
            VisitaId = dto.VisitaId,
            SalaId = dto.SalaId,
            SalaOrigenId = dto.SalaId,
            FuncionarioId = dto.FuncionarioId,
            Nnumero = nuevoNumero,
            Scodigo = codigo,
            Sprioridad = dto.Sprioridad,
            Estado = "EnEspera",
            DfechaCreadoEn = ahora,
            DfechaLlamadoEn = ahora,
            DfechaInicioAtencionEn = ahora,
            DfechaFinalizadoEn = ahora,
            NusuarioCreacion = 1,
            DfechaCreacion = ahora
        };

        _db.Turnos.Add(turno);
        await _db.SaveChangesAsync();

        var historial = new HistorialTurno
        {
            TurnoId = turno.IdTurno,
            FuncionarioId = dto.FuncionarioId,
            Saccion = "REGISTRO",
            SestadoAnterior = string.Empty,
            SestadoNuevo = "EnEspera",
            Sdetalle = $"Turno {codigo} registrado",
            DfechaEvento = ahora,
            NusuarioCreacion = 1,
            DfechaCreacion = ahora
        };
        _db.HistorialTurnos.Add(historial);
        await _db.SaveChangesAsync();

        return (await GetByIdAsync(turno.IdTurno))!;
    }

    public async Task<TurnoResponseDto?> LlamarTurnoAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "Llamado", "LLAMADO", t => t.DfechaLlamadoEn = DateTime.UtcNow);
    }

    public async Task<TurnoResponseDto?> IniciarAtencionAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "EnAtencion", "INICIO_ATENCION", t => t.DfechaInicioAtencionEn = DateTime.UtcNow);
    }

    public async Task<TurnoResponseDto?> FinalizarAtencionAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "Atendido", "FINALIZADO", t => t.DfechaFinalizadoEn = DateTime.UtcNow);
    }

    public async Task<TurnoResponseDto?> MarcarNoPresentadoAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "NoPresentado", "NO_PRESENTADO", _ => { });
    }

    public async Task<TurnoResponseDto?> CancelarTurnoAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "Cancelado", "CANCELADO", t =>
        {
            if (!string.IsNullOrWhiteSpace(dto.Motivo))
                t.SmotivoCammbio = dto.Motivo;
        });
    }

    private async Task<TurnoResponseDto?> CambiarEstadoAsync(
        int id,
        TurnoCambioEstadoDto dto,
        string nuevoEstado,
        string accion,
        Action<Turno> actualizarCampos)
    {
        var turno = await _db.Turnos.FindAsync(id);
        if (turno is null) return null;

        var estadoAnterior = turno.Estado ?? string.Empty;
        turno.Estado = nuevoEstado;
        actualizarCampos(turno);
        turno.NusuarioActualizacion = 1;
        turno.DfechaActualizacion = DateTime.UtcNow;

        var ahora = DateTime.UtcNow;
        var historial = new HistorialTurno
        {
            TurnoId = turno.IdTurno,
            FuncionarioId = dto.FuncionarioId > 0 ? dto.FuncionarioId : turno.FuncionarioId,
            Saccion = accion,
            SestadoAnterior = estadoAnterior,
            SestadoNuevo = nuevoEstado,
            Sdetalle = dto.Detalle ?? $"Turno {turno.Scodigo} -> {nuevoEstado}",
            DfechaEvento = ahora,
            NusuarioCreacion = 1,
            DfechaCreacion = ahora
        };
        _db.HistorialTurnos.Add(historial);
        await _db.SaveChangesAsync();

        return await GetByIdAsync(id);
    }

    private static TurnoResponseDto MapToDto(Turno t) => new()
    {
        IdTurno = t.IdTurno,
        Scodigo = t.Scodigo,
        Nnumero = t.Nnumero,
        Estado = t.Estado,
        Sprioridad = t.Sprioridad,
        SalaId = t.SalaId,
        NombreSala = t.Sala?.Snombre ?? string.Empty,
        VisitaId = t.VisitaId,
        NombreVisitante = t.Visita?.Visitante?.NombreCompleto ?? string.Empty,
        DocumentoVisitante = t.Visita?.Visitante?.Documento ?? string.Empty,
        FuncionarioId = t.FuncionarioId,
        NombreFuncionario = t.Funcionario?.NombreCompleto ?? string.Empty,
        SmotivoCammbio = t.SmotivoCammbio,
        DfechaCreadoEn = t.DfechaCreadoEn,
        DfechaLlamadoEn = t.DfechaLlamadoEn,
        DfechaInicioAtencionEn = t.DfechaInicioAtencionEn,
        DfechaFinalizadoEn = t.DfechaFinalizadoEn,
        DfechaCreacion = t.DfechaCreacion
    };
}

