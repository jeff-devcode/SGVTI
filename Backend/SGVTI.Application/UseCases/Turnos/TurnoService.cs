using SGVTI.Application.Abstractions;
using SGVTI.Application.DTOs.Turnos;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;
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
    private readonly ITurnoRepository _repository;
    private readonly ISalaRepository _salas;
    private readonly IVisitaRepository _visitas;
    private readonly ITurnoNotifier _notifier;
    private readonly IClock _clock;
    private readonly ITransactionManager _transactionManager;

    public TurnoService(
        ITurnoRepository repository,
        ISalaRepository salas,
        IVisitaRepository visitas,
        ITurnoNotifier notifier,
        IClock clock,
        ITransactionManager transactionManager)
    {
        _repository = repository;
        _salas = salas;
        _visitas = visitas;
        _notifier = notifier;
        _clock = clock;
        _transactionManager = transactionManager;
    }

    public async Task<IEnumerable<TurnoResponseDto>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado)
    {
        var turnos = await _repository.GetTurnosDiaAsync(fecha, salaId, estado);
        return turnos.Select(MapToDto);
    }

    public async Task<IEnumerable<TurnoResponseDto>> GetColaEsperaAsync(int? salaId)
    {
        var turnos = await _repository.GetColaEsperaAsync(salaId);
        return turnos.Select(MapToDto);
    }

    public async Task<IEnumerable<TurnoPublicoDto>> GetPantallaPublicaAsync(int limite = 20)
    {
        var turnos = await _repository.GetPantallaPublicaAsync(limite);
        return turnos.Select(t => new TurnoPublicoDto
        {
            IdTurno = t.IdTurno,
            SalaId = t.SalaId,
            Nnumero = t.Nnumero,
            Scodigo = t.Scodigo,
            NombreSala = t.Sala?.Snombre ?? string.Empty,
            Estado = t.Estado,
            Sprioridad = t.Sprioridad,
            NombreVisitante = t.Visita?.Visitante?.NombreCompleto ?? string.Empty,
            DocumentoVisitante = t.Visita?.Visitante?.Documento ?? string.Empty,
            DfechaCreadoEn = t.DfechaCreadoEn,
            DfechaLlamadoEn = t.DfechaLlamadoEn
        });
    }

    public async Task<ResumenDiarioDto> GetResumenDiarioAsync(DateTime? fecha)
    {
        var dia = (fecha ?? CaracasTime.Hoy).Date;
        var (total, enEspera, llamados, atendidos, enAtencion, noPresentados, porSala) = await _repository.GetResumenDiarioAsync(fecha);

        return new ResumenDiarioDto
        {
            Fecha = dia,
            TotalTurnos = total,
            EnEspera = enEspera,
            Llamados = llamados,
            Atendidos = atendidos,
            EnAtencion = enAtencion,
            NoPresentados = noPresentados,
            TurnosPorSala = porSala
        };
    }

    public async Task<TurnoResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _repository.GetByIdWithDetailsAsync(id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<TurnoResponseDto> RegistrarTurnoAsync(TurnoCreateDto dto)
    {
        var hoy = CaracasTime.Hoy;

        // 1) La visita debe existir (evita que una FK inválida llegue como 500)
        var visita = await _visitas.GetByIdAsync(dto.VisitaId)
            ?? throw new ReglaNegocioException(
                $"La visita {dto.VisitaId} no existe.", TipoErrorNegocio.Validacion);

        // 2) Un visitante no puede tener dos turnos activos a la vez
        var turnoActivo = await _repository.GetTurnoActivoPorVisitanteAsync(visita.VisitanteId, hoy);

        if (turnoActivo is not null)
        {
            var salaActiva = turnoActivo.Sala?.Snombre ?? "su sala asignada";
            throw new ReglaNegocioException(
                $"El visitante ya tiene el turno {turnoActivo.Scodigo} en estado '{turnoActivo.Estado}' " +
                $"en la sala {salaActiva}. Debe esperar a que sea atendido, marcado como no presentado o cancelado.");
        }

        // 3) Recién ahora se calcula el número y el código
        var sala = await _salas.GetByIdAsync(dto.SalaId)
            ?? throw new InvalidOperationException($"La Sala {dto.SalaId} no existe.");
        var prefijo = SalaPrefijos.Obtener(sala.Snombre);
        var nuevoNumero = await _repository.GetSiguienteNumeroAsync(dto.SalaId, hoy);
        var codigo = $"T{prefijo}-{nuevoNumero:D3}";
        var ahora = _clock.UtcNow;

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
            DfechaFinalizadoEn = ahora
        };

        await using var transaction = await _transactionManager.BeginTransactionAsync();

        await _repository.AddAsync(turno);
        await _repository.SaveChangesAsync();

        var historial = new HistorialTurno
        {
            TurnoId = turno.IdTurno,
            FuncionarioId = dto.FuncionarioId,
            Saccion = "REGISTRO",
            SestadoAnterior = string.Empty,
            SestadoNuevo = "EnEspera",
            Sdetalle = $"Turno {codigo} registrado",
            DfechaEvento = ahora
        };

        await _repository.AddHistorialAsync(historial);
        await _repository.SaveChangesAsync();

        var creado = await GetByIdAsync(turno.IdTurno)
            ?? throw new InvalidOperationException(
                $"No se pudo recuperar el turno {codigo} recién creado."
            );

        await transaction.CommitAsync();

        // Se notifica después de confirmar la transacción: si falla, no se difunde nada.
        await _notifier.NotificarTurnoCreadoAsync(creado);

        return creado;
    }

    public async Task<TurnoResponseDto?> LlamarTurnoAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "Llamado", "LLAMADO", t => t.DfechaLlamadoEn = _clock.UtcNow);
    }

    public async Task<TurnoResponseDto?> IniciarAtencionAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "EnAtencion", "INICIO_ATENCION", t => t.DfechaInicioAtencionEn = _clock.UtcNow);
    }

    public async Task<TurnoResponseDto?> FinalizarAtencionAsync(int id, TurnoCambioEstadoDto dto)
    {
        return await CambiarEstadoAsync(id, dto, "Atendido", "FINALIZADO", t => t.DfechaFinalizadoEn = _clock.UtcNow);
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
        var turno = await _repository.GetByIdAsync(id);
        if (turno is null) return null;

        var estadoAnterior = turno.Estado ?? string.Empty;
        turno.Estado = nuevoEstado;
        actualizarCampos(turno);

        var ahora = _clock.UtcNow;
        var historial = new HistorialTurno
        {
            TurnoId = turno.IdTurno,
            FuncionarioId = dto.FuncionarioId > 0 ? dto.FuncionarioId : turno.FuncionarioId,
            Saccion = accion,
            SestadoAnterior = estadoAnterior,
            SestadoNuevo = nuevoEstado,
            Sdetalle = dto.Detalle ?? $"Turno {turno.Scodigo} -> {nuevoEstado}",
            DfechaEvento = ahora
        };

        await _repository.UpdateAsync(turno);
        await _repository.AddHistorialAsync(historial);
        await _repository.SaveChangesAsync();

        // return await GetByIdAsync(id);

        var actualizado = await GetByIdAsync(id);

        if(actualizado is not null)
        {
            await _notifier.NotificarTurnoActualizadoAsync(actualizado);
        }

        return actualizado;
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
