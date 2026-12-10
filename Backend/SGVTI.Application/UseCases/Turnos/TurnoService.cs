using SGVTI.Application.Abstractions;
using SGVTI.Application.DTOs.Turnos;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Turnos;

public interface ITurnoService
{
    Task<IEnumerable<TurnoResponseDto>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado, int? funcionarioId = null);
    Task<IEnumerable<TurnoResponseDto>> GetColaEsperaAsync(int? salaId);
    Task<IEnumerable<TurnoPublicoDto>> GetPantallaPublicaAsync(int limite = 20);
    Task<ResumenDiarioDto> GetResumenDiarioAsync(DateTime? fecha);
    Task<TurnoResponseDto?> GetByIdAsync(int id);
    Task<TurnoResponseDto> RegistrarTurnoAsync(TurnoCreateDto dto);
    Task<TurnoResponseDto?> LlamarTurnoAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto> LlamarSiguienteAsync(int salaId, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> IniciarAtencionAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> FinalizarAtencionAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> MarcarNoPresentadoAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> CancelarTurnoAsync(int id, TurnoCambioEstadoDto dto);
    Task<TurnoResponseDto?> ReasignarTurnoAsync(int id, TurnoReasignarDto dto);
    Task<TurnoResponseDto?> ReasignarAtencionAsync(int id, TurnoReasignarAtencionDto dto);
}

public class TurnoService : ITurnoService
{
    private static readonly string[] EstadosEnEspera = { "EnEspera", "EN_ESPERA" };
    private static readonly string[] EstadosLlamado = { "Llamado", "LLAMADO" };
    private static readonly string[] EstadosEnAtencion = { "EnAtencion", "EN_ATENCION" };
    private static readonly string[] EstadosCancelables = { "EnEspera", "EN_ESPERA", "Llamado", "LLAMADO" };
    private static readonly string[] EstadosTransferibles = { "EnEspera", "EN_ESPERA", "Llamado", "LLAMADO" };

    private readonly ITurnoRepository _repository;
    private readonly ISalaRepository _salas;
    private readonly IVisitaRepository _visitas;
    private readonly ITipoAtencionRepository _tiposAtencion;
    private readonly IFuncionarioRepository _funcionarios;
    private readonly ITurnoNotifier _notifier;
    private readonly IClock _clock;
    private readonly ITransactionManager _transactionManager;
    private readonly ICurrentUserService _currentUser;

    public TurnoService(
        ITurnoRepository repository,
        ISalaRepository salas,
        IVisitaRepository visitas,
        ITipoAtencionRepository tiposAtencion,
        IFuncionarioRepository funcionarios,
        ITurnoNotifier notifier,
        IClock clock,
        ITransactionManager transactionManager,
        ICurrentUserService currentUser)
    {
        _repository = repository;
        _salas = salas;
        _visitas = visitas;
        _tiposAtencion = tiposAtencion;
        _funcionarios = funcionarios;
        _notifier = notifier;
        _clock = clock;
        _transactionManager = transactionManager;
        _currentUser = currentUser;
    }

    public async Task<IEnumerable<TurnoResponseDto>> GetTurnosDiaAsync(DateTime? fecha, int? salaId, string? estado, int? funcionarioId = null)
    {
        var turnos = await _repository.GetTurnosDiaAsync(fecha, salaId, estado, funcionarioId);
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
            SaliasFuncionario = t.Funcionario?.SaliasFuncionario,
            DfechaCreadoEn = t.DfechaCreadoEn,
            DfechaLlamadoEn = FechaLlamadoVisible(t)
        });
    }

    public async Task<ResumenDiarioDto> GetResumenDiarioAsync(DateTime? fecha)
    {
        var dia = (fecha ?? CaracasTime.Hoy).Date;
        var (total, enEspera, llamados, atendidos, enAtencion, noPresentados, transferidos, porSala) =
            await _repository.GetResumenDiarioAsync(fecha);

        return new ResumenDiarioDto
        {
            Fecha = dia,
            TotalTurnos = total,
            EnEspera = enEspera,
            Llamados = llamados,
            Atendidos = atendidos,
            EnAtencion = enAtencion,
            NoPresentados = noPresentados,
            Transferidos = transferidos,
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
        var visita = await _visitas.GetByIdWithDetailsAsync(dto.VisitaId)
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
        var tipoAtencion = visita.TipoAtencion;
        if (tipoAtencion is null ||
            !tipoAtencion.Benabled ||
            (tipoAtencion.SalaId.HasValue && tipoAtencion.SalaId.Value != dto.SalaId))
        {
            throw new ReglaNegocioException(
                "El motivo seleccionado no está disponible en la sala indicada.",
                TipoErrorNegocio.Validacion);
        }

        var prefijo = SalaPrefijos.Obtener(sala.Snombre);
        var nuevoNumero = await _repository.GetSiguienteNumeroAsync(dto.SalaId, hoy);
        var codigo = $"T{prefijo}-{nuevoNumero:D3}";
        var ahora = _clock.UtcNow;
        var prioridad = EsPrioridadObligatoriaEnReclamo(sala, tipoAtencion)
            ? "Prioritario"
            : dto.Sprioridad;

        var turno = new Turno
        {
            VisitaId = dto.VisitaId,
            SalaId = dto.SalaId,
            SalaOrigenId = dto.SalaId,
            FuncionarioId = dto.FuncionarioId,
            Nnumero = nuevoNumero,
            Scodigo = codigo,
            Sprioridad = prioridad,
            Estado = "EnEspera",
            DfechaCreadoEn = ahora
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
        ValidarNoReceptor("llamar turnos");
        var turno = await _repository.GetByIdNoTrackingAsync(id);
        if (turno is null) return null;

        var agenteId = dto.FuncionarioId > 0 ? dto.FuncionarioId : turno.FuncionarioId;
        var estado = NormalizarEstado(turno.Estado);

        // Repetir el llamado de un turno ya llamado: no cambia de dueño.
        if (estado == "llamado")
        {
            await ValidarAgenteSinTurnoActivoAsync(agenteId, id);
            return await AplicarCambioEstadoAsync(
                turno,
                EstadosLlamado,
                "Llamado",
                "LLAMADO",
                funcionarioId: null,
                fechaLlamado: _clock.UtcNow,
                detalle: dto.Detalle);
        }

        if (estado != "enespera")
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} está en estado '{turno.Estado}' y no puede llamarse.",
                TipoErrorNegocio.Conflicto);
        }

        await ValidarAgenteSinTurnoActivoAsync(agenteId, id);

        return await AplicarCambioEstadoAsync(
            turno,
            EstadosEnEspera,
            "Llamado",
            "LLAMADO",
            funcionarioId: agenteId > 0 ? agenteId : null,
            fechaLlamado: _clock.UtcNow,
            detalle: dto.Detalle);
    }

    public async Task<TurnoResponseDto> LlamarSiguienteAsync(int salaId, TurnoCambioEstadoDto dto)
    {
        ValidarNoReceptor("llamar turnos");
        var agenteId = dto.FuncionarioId > 0 ? dto.FuncionarioId : 0;

        // Un agente solo puede tener un turno activo a la vez.
        await ValidarAgenteSinTurnoActivoAsync(agenteId, 0);

        const int maxIntentos = 10;
        for (var intento = 0; intento < maxIntentos; intento++)
        {
            var siguiente = await _repository.GetSiguienteEnEsperaAsync(salaId, CaracasTime.Hoy);

            if (siguiente is null)
            {
                if (intento == 0)
                {
                    throw new ReglaNegocioException(
                        "No hay turnos en espera en esta sala.",
                        TipoErrorNegocio.NoEncontrado);
                }

                break;
            }

            try
            {
                return await AplicarCambioEstadoAsync(
                    siguiente,
                    EstadosEnEspera,
                    "Llamado",
                    "LLAMADO",
                    funcionarioId: agenteId > 0 ? agenteId : null,
                    fechaLlamado: _clock.UtcNow,
                    detalle: dto.Detalle);
            }
            catch (ReglaNegocioException ex) when (ex.Tipo == TipoErrorNegocio.Conflicto)
            {
                // Otro agente reclamó este turno primero: se intenta con el siguiente.
            }
        }

        throw new ReglaNegocioException(
            "Otros agentes tomaron los turnos disponibles. Actualice la cola e intente nuevamente.",
            TipoErrorNegocio.Conflicto);
    }

    public async Task<TurnoResponseDto?> IniciarAtencionAsync(int id, TurnoCambioEstadoDto dto)
    {
        ValidarNoReceptor("iniciar atenciones");
        var turno = await _repository.GetByIdNoTrackingAsync(id);
        if (turno is null) return null;

        if (NormalizarEstado(turno.Estado) != "llamado")
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} no está en estado Llamado; no se puede iniciar la atención.",
                TipoErrorNegocio.Conflicto);
        }

        var agenteId = dto.FuncionarioId > 0 ? dto.FuncionarioId : turno.FuncionarioId;
        await ValidarAgenteSinTurnoActivoAsync(agenteId, id);

        return await AplicarCambioEstadoAsync(
            turno,
            EstadosLlamado,
            "EnAtencion",
            "INICIO_ATENCION",
            funcionarioId: agenteId > 0 ? agenteId : null,
            fechaInicioAtencion: _clock.UtcNow,
            detalle: dto.Detalle);
    }

    public async Task<TurnoResponseDto?> FinalizarAtencionAsync(int id, TurnoCambioEstadoDto dto)
    {
        ValidarNoReceptor("finalizar atenciones");
        var turno = await _repository.GetByIdNoTrackingAsync(id);
        if (turno is null) return null;

        if (NormalizarEstado(turno.Estado) != "enatencion")
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} no está en atención; no se puede finalizar.",
                TipoErrorNegocio.Conflicto);
        }

        return await AplicarCambioEstadoAsync(
            turno,
            EstadosEnAtencion,
            "Atendido",
            "FINALIZADO",
            funcionarioId: dto.FuncionarioId > 0 ? dto.FuncionarioId : null,
            fechaFinalizado: _clock.UtcNow,
            detalle: dto.Detalle);
    }

    public async Task<TurnoResponseDto?> MarcarNoPresentadoAsync(int id, TurnoCambioEstadoDto dto)
    {
        ValidarNoReceptor("marcar turnos como no presentados");
        var turno = await _repository.GetByIdNoTrackingAsync(id);
        if (turno is null) return null;

        if (NormalizarEstado(turno.Estado) != "llamado")
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} no está en estado Llamado; no se puede marcar como no presentado.",
                TipoErrorNegocio.Conflicto);
        }

        return await AplicarCambioEstadoAsync(
            turno,
            EstadosLlamado,
            "NoPresentado",
            "NO_PRESENTADO",
            funcionarioId: dto.FuncionarioId > 0 ? dto.FuncionarioId : null,
            fechaFinalizado: _clock.UtcNow,
            detalle: dto.Detalle);
    }

    public async Task<TurnoResponseDto?> CancelarTurnoAsync(int id, TurnoCambioEstadoDto dto)
    {
        ValidarNoReceptor("cancelar turnos");
        var turno = await _repository.GetByIdNoTrackingAsync(id);
        if (turno is null) return null;

        var estado = NormalizarEstado(turno.Estado);
        if (estado != "enespera" && estado != "llamado")
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} está en estado '{turno.Estado}' y no puede cancelarse.",
                TipoErrorNegocio.Conflicto);
        }

        return await AplicarCambioEstadoAsync(
            turno,
            EstadosCancelables,
            "Cancelado",
            "CANCELADO",
            funcionarioId: dto.FuncionarioId > 0 ? dto.FuncionarioId : null,
            fechaFinalizado: _clock.UtcNow,
            motivo: dto.Motivo,
            detalle: dto.Detalle);
    }

    /// <summary>
    /// Reasigna un turno llamado a otro agente. Solo el administrador puede hacerlo.
    /// Se permite entre salas; el agente destino debe estar activo y sin otro turno activo.
    /// </summary>
    public async Task<TurnoResponseDto?> ReasignarTurnoAsync(int id, TurnoReasignarDto dto)
    {
        if (!_currentUser.IsAdmin && !_currentUser.IsReceptor)
        {
            throw new ReglaNegocioException(
                "Solo un administrador o un receptor puede reasignar turnos.",
                TipoErrorNegocio.NoAutorizado);
        }

        if (dto.FuncionarioId <= 0)
        {
            throw new ReglaNegocioException(
                "Debe indicar el funcionario al que se reasignará el turno.",
                TipoErrorNegocio.Validacion);
        }

        var turno = await _repository.GetByIdNoTrackingAsync(id);
        if (turno is null) return null;

        if (NormalizarEstado(turno.Estado) != "llamado")
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} no está en estado Llamado; no puede reasignarse.",
                TipoErrorNegocio.Conflicto);
        }

        if (turno.FuncionarioId == dto.FuncionarioId)
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} ya está asignado a ese funcionario.",
                TipoErrorNegocio.Validacion);
        }

        var agente = await _funcionarios.GetByIdWithDetailsAsync(dto.FuncionarioId)
            ?? throw new ReglaNegocioException(
                $"El funcionario {dto.FuncionarioId} no existe.",
                TipoErrorNegocio.Validacion);

        var esFuncionario = agente.RolId == 3 ||
            string.Equals(agente.Rol?.Sdescripcion, "Funcionario", StringComparison.OrdinalIgnoreCase);

        if (!esFuncionario || !agente.Benabled)
        {
            throw new ReglaNegocioException(
                "El turno solo puede reasignarse a un funcionario activo.",
                TipoErrorNegocio.Validacion);
        }

        var activo = await _repository.GetTurnoActivoPorFuncionarioAsync(agente.IdFuncionario, CaracasTime.Hoy);
        if (activo is not null && activo.IdTurno != id)
        {
            throw new ReglaNegocioException(
                $"El funcionario {agente.NombreCompleto} ya tiene el turno {activo.Scodigo} en estado '{activo.Estado}'. " +
                "Debe finalizarlo o marcarlo como no presentado antes de recibir otro.",
                TipoErrorNegocio.Conflicto);
        }

        await using var transaction = await _transactionManager.BeginTransactionAsync();

        var cambiado = await _repository.TryReasignarFuncionarioAsync(
            id,
            EstadosLlamado,
            agente.IdFuncionario);

        if (!cambiado)
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} fue actualizado por otro usuario. Actualice la cola e intente nuevamente.",
                TipoErrorNegocio.Conflicto);
        }

        var ahora = _clock.UtcNow;
        var historial = new HistorialTurno
        {
            TurnoId = turno.IdTurno,
            FuncionarioId = agente.IdFuncionario,
            Saccion = "REASIGNADO",
            SestadoAnterior = turno.Estado ?? string.Empty,
            SestadoNuevo = turno.Estado ?? "Llamado",
            Sdetalle = string.IsNullOrWhiteSpace(dto.Detalle)
                ? $"Turno {turno.Scodigo} reasignado a {agente.NombreCompleto}"
                : dto.Detalle!,
            DfechaEvento = ahora
        };

        await _repository.AddHistorialAsync(historial);
        await _repository.SaveChangesAsync();

        var actualizado = await _repository.GetByIdNoTrackingAsync(turno.IdTurno)
            ?? throw new InvalidOperationException(
                $"No se pudo recuperar el turno {turno.IdTurno} reasignado.");

        await transaction.CommitAsync();

        var resultado = MapToDto(actualizado);
        await _notifier.NotificarTurnoActualizadoAsync(resultado);
        return resultado;
    }

    public async Task<TurnoResponseDto?> ReasignarAtencionAsync(int id, TurnoReasignarAtencionDto dto)
    {
        if (!_currentUser.IsAdmin && !_currentUser.IsReceptor)
        {
            throw new ReglaNegocioException(
                "Solo un administrador o un receptor puede reasignar turnos a otra sala.",
                TipoErrorNegocio.NoAutorizado);
        }

        if (_currentUser.IdFuncionario is not > 0)
        {
            throw new ReglaNegocioException(
                "No se pudo identificar al usuario para registrar la reasignación.",
                TipoErrorNegocio.Validacion);
        }

        if (dto.SalaId <= 0)
        {
            throw new ReglaNegocioException(
                "Debe indicar la sala de destino.",
                TipoErrorNegocio.Validacion);
        }

        if (dto.TipoAtencionId <= 0)
        {
            throw new ReglaNegocioException(
                "Debe seleccionar el motivo de atención para la sala destino.",
                TipoErrorNegocio.Validacion);
        }

        var turno = await _repository.GetByIdNoTrackingAsync(id);
        if (turno is null) return null;

        var estadoTurno = NormalizarEstado(turno.Estado);
        if (estadoTurno != "enespera" && estadoTurno != "llamado")
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} no está en espera ni llamado; no puede transferirse.",
                TipoErrorNegocio.Conflicto);
        }

        var salaDestino = await _salas.GetByIdAsync(dto.SalaId);
        if (salaDestino is null || !salaDestino.Benabled)
        {
            throw new ReglaNegocioException(
                "La sala de destino no existe o está inactiva.",
                TipoErrorNegocio.Validacion);
        }

        if (turno.SalaId == dto.SalaId)
        {
            throw new ReglaNegocioException(
                "La sala de destino debe ser distinta a la sala actual.",
                TipoErrorNegocio.Validacion);
        }

        var tipoAtencionDestino = await _tiposAtencion.GetByIdWithSalaAsync(dto.TipoAtencionId);
        if (tipoAtencionDestino is null ||
            !tipoAtencionDestino.Benabled ||
            tipoAtencionDestino.SalaId != salaDestino.IdSala)
        {
            throw new ReglaNegocioException(
                "El motivo seleccionado no está disponible para la sala destino.",
                TipoErrorNegocio.Validacion);
        }

        var turnoActivo = await _repository.GetTurnoActivoPorVisitanteAsync(
            turno.Visita.VisitanteId,
            CaracasTime.Hoy);
        if (turnoActivo is not null && turnoActivo.IdTurno != turno.IdTurno)
        {
            throw new ReglaNegocioException(
                $"El visitante ya tiene el turno activo {turnoActivo.Scodigo} y no puede recibir otra transferencia.",
                TipoErrorNegocio.Conflicto);
        }

        var prioridadObligatoria = EsPrioridadObligatoriaEnReclamo(
            salaDestino,
            tipoAtencionDestino);
        var prioridad = dto.Prioritario || prioridadObligatoria ? "Prioritario" : "Normal";

        var hoy = CaracasTime.Hoy;
        var ahora = _clock.UtcNow;
        var nuevoNumero = await _repository.GetSiguienteNumeroAsync(salaDestino.IdSala, hoy);
        var codigoNuevo = $"T{SalaPrefijos.Obtener(salaDestino.Snombre)}-{nuevoNumero:D3}";
        var detalleTransferencia =
            $"Transferido de {turno.Sala?.Snombre ?? $"sala {turno.SalaId}"} a {salaDestino.Snombre}; " +
            $"nuevo turno {codigoNuevo}. Motivo: {tipoAtencionDestino.Snombre}. Prioritario: {prioridad}.";
        var detalleNuevoTurno =
            $"Creado por transferencia del turno {turno.Scodigo}. Motivo: {tipoAtencionDestino.Snombre}. Prioritario: {prioridad}.";

        await using var transaction = await _transactionManager.BeginTransactionAsync();
        var cambiado = await _repository.TryCambiarEstadoAsync(
            id,
            EstadosTransferibles,
            "Transferido",
            funcionarioId: null,
            fechaFinalizado: ahora,
            motivo: $"Transferido con motivo: {tipoAtencionDestino.Snombre}");

        if (!cambiado)
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} fue actualizado por otro usuario. Actualice la cola e intente nuevamente.",
                TipoErrorNegocio.Conflicto);
        }

        var nuevaVisita = new Visita
        {
            VisitanteId = turno.Visita.VisitanteId,
            TipoAtencionId = tipoAtencionDestino.IdTipoAtencion,
            ReceptorId = turno.Visita.ReceptorId,
            DfechaIngreso = ahora,
            Sobservacion = turno.Visita.Sobservacion,
            BingresoEquipo = turno.Visita.BingresoEquipo,
            SserialEquipo = turno.Visita.SserialEquipo
        };
        await _visitas.AddAsync(nuevaVisita);
        await _visitas.SaveChangesAsync();

        var nuevoTurno = new Turno
        {
            VisitaId = nuevaVisita.IdVisita,
            SalaId = salaDestino.IdSala,
            SalaOrigenId = turno.SalaId,
            // Se conserva el receptor original de la visita; el administrador solo autoriza la transferencia.
            FuncionarioId = turno.Visita.ReceptorId,
            Nnumero = nuevoNumero,
            Scodigo = codigoNuevo,
            Sprioridad = prioridad,
            Estado = "EnEspera",
            SmotivoCammbio = $"Transferido con motivo: {tipoAtencionDestino.Snombre}",
            DfechaCreadoEn = ahora
        };

        await _repository.AddAsync(nuevoTurno);
        await _repository.SaveChangesAsync();

        await _repository.AddHistorialAsync(new HistorialTurno
        {
            TurnoId = turno.IdTurno,
            FuncionarioId = _currentUser.IdFuncionario.Value,
            Saccion = "TRANSFERIDO",
            SestadoAnterior = turno.Estado ?? string.Empty,
            SestadoNuevo = "Transferido",
            Sdetalle = detalleTransferencia,
            DfechaEvento = ahora
        });
        await _repository.AddHistorialAsync(new HistorialTurno
        {
            TurnoId = nuevoTurno.IdTurno,
            FuncionarioId = _currentUser.IdFuncionario.Value,
            Saccion = "RECIBIDO_TRANSFERENCIA",
            SestadoAnterior = string.Empty,
            SestadoNuevo = "EnEspera",
            Sdetalle = detalleNuevoTurno,
            DfechaEvento = ahora
        });
        await _repository.SaveChangesAsync();

        var turnoTransferido = await _repository.GetByIdNoTrackingAsync(id)
            ?? throw new InvalidOperationException($"No se pudo recuperar el turno {id} transferido.");
        var nuevoTurnoCreado = await _repository.GetByIdNoTrackingAsync(nuevoTurno.IdTurno)
            ?? throw new InvalidOperationException($"No se pudo recuperar el turno nuevo {nuevoTurno.IdTurno}.");

        await transaction.CommitAsync();

        var transferidoDto = MapToDto(turnoTransferido);
        var nuevoDto = MapToDto(nuevoTurnoCreado);
        await _notifier.NotificarTurnoActualizadoAsync(transferidoDto);
        await _notifier.NotificarTurnoActualizadoAsync(nuevoDto);
        return nuevoDto;
    }

    /// <summary>
    /// Aplica un cambio de estado de forma atómica y registra el historial en la misma transacción.
    /// Lanza <see cref="ReglaNegocioException"/> de tipo Conflicto si otro agente ya cambió el turno.
    /// </summary>
    private async Task<TurnoResponseDto> AplicarCambioEstadoAsync(
        Turno turno,
        string[] estadosEsperados,
        string nuevoEstado,
        string accion,
        int? funcionarioId,
        DateTime? fechaLlamado = null,
        DateTime? fechaInicioAtencion = null,
        DateTime? fechaFinalizado = null,
        string? motivo = null,
        string? detalle = null)
    {
        await using var transaction = await _transactionManager.BeginTransactionAsync();

        var cambiado = await _repository.TryCambiarEstadoAsync(
            turno.IdTurno,
            estadosEsperados,
            nuevoEstado,
            funcionarioId,
            fechaLlamado,
            fechaInicioAtencion,
            fechaFinalizado,
            motivo);

        if (!cambiado)
        {
            throw new ReglaNegocioException(
                $"El turno {turno.Scodigo} fue actualizado por otro agente. Actualice la cola e intente nuevamente.",
                TipoErrorNegocio.Conflicto);
        }

        var ahora = _clock.UtcNow;
        var historial = new HistorialTurno
        {
            TurnoId = turno.IdTurno,
            FuncionarioId = funcionarioId ?? turno.FuncionarioId,
            Saccion = accion,
            SestadoAnterior = turno.Estado ?? string.Empty,
            SestadoNuevo = nuevoEstado,
            Sdetalle = string.IsNullOrWhiteSpace(detalle)
                ? $"Turno {turno.Scodigo} -> {nuevoEstado}"
                : detalle!,
            DfechaEvento = ahora
        };

        await _repository.AddHistorialAsync(historial);
        await _repository.SaveChangesAsync();

        var actualizado = await _repository.GetByIdNoTrackingAsync(turno.IdTurno)
            ?? throw new InvalidOperationException(
                $"No se pudo recuperar el turno {turno.IdTurno} actualizado.");

        await transaction.CommitAsync();

        var resultado = MapToDto(actualizado);
        await _notifier.NotificarTurnoActualizadoAsync(resultado);
        return resultado;
    }

    /// <summary>
    ///El rol Receptor solo consulta, exporta y reasigna; no opera turnos.
    /// </summary>
    private void ValidarNoReceptor(string accion)
    {
        if (_currentUser.IsReceptor)
        {
            throw new ReglaNegocioException(
                $"El rol Receptor no puede {accion}.",
                TipoErrorNegocio.NoAutorizado);
        }
    }

    /// <summary>
    /// Impide que un agente tenga dos turnos activos (Llamado o EnAtencion) al mismo tiempo.
    /// </summary>
    private async Task ValidarAgenteSinTurnoActivoAsync(int funcionarioId, int turnoActualId)
    {
        if (funcionarioId <= 0) return;

        // El administrador puede supervisar varios turnos a la vez. Si llama
        // para sí mismo, no se le aplica la regla de un único turno activo.
        if (_currentUser.IsAdmin && _currentUser.IdFuncionario == funcionarioId) return;

        var activo = await _repository.GetTurnoActivoPorFuncionarioAsync(funcionarioId, CaracasTime.Hoy);
        if (activo is not null && activo.IdTurno != turnoActualId)
        {
            throw new ReglaNegocioException(
                $"El agente ya tiene el turno {activo.Scodigo} en estado '{activo.Estado}'. " +
                "Debe finalizarlo o marcarlo como no presentado antes de tomar otro.",
                TipoErrorNegocio.Conflicto);
        }
    }

    private static string NormalizarEstado(string? estado) =>
        (estado ?? string.Empty).Replace("_", string.Empty).Trim().ToLowerInvariant();

    private static bool EsPrioridadObligatoriaEnReclamo(Sala? sala, TipoAtencion? motivo)
    {
        var nombreSala = (sala?.Snombre ?? string.Empty)
            .Replace(" ", string.Empty)
            .ToLowerInvariant();
        var esSalaReclamo = nombreSala.Contains("reclamo");

        var nombreMotivo = (motivo?.Snombre ?? string.Empty).Trim();
        var esMotivoCalidadTestigos =
            string.Equals(nombreMotivo, "Calidad de Testigos", StringComparison.OrdinalIgnoreCase);

        return esSalaReclamo && esMotivoCalidadTestigos;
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
        TipoAtencionId = t.Visita?.TipoAtencionId ?? 0,
        NombreTipoAtencion = t.Visita?.TipoAtencion?.Snombre ?? string.Empty,
        VisitaId = t.VisitaId,
        NombreVisitante = t.Visita?.Visitante?.NombreCompleto ?? string.Empty,
        DocumentoVisitante = t.Visita?.Visitante?.Documento ?? string.Empty,
        FuncionarioId = t.FuncionarioId,
        NombreFuncionario = t.Funcionario?.NombreCompleto ?? string.Empty,
        SaliasFuncionario = t.Funcionario?.SaliasFuncionario ?? string.Empty,
        SmotivoCammbio = t.SmotivoCammbio,
        CantidadLlamados = t.CantidadLlamados,
        DfechaCreadoEn = t.DfechaCreadoEn,
        DfechaLlamadoEn = FechaLlamadoVisible(t),
        DfechaInicioAtencionEn = FechaInicioVisible(t),
        DfechaFinalizadoEn = FechaFinVisible(t),
        DfechaCreacion = t.DfechaCreacion
    };

    /// <summary>
    /// Convierte el centinela DateTime.MinValue en null: los turnos no deben
    /// exponer una hora de evento que todavía no ocurrió.
    /// </summary>
    private static DateTime? FechaEvento(DateTime valor) =>
        valor == default ? null : valor;

    private static bool EstadoConLlamado(string? estado) =>
        NormalizarEstado(estado) is "llamado" or "enatencion" or "atendido" or "nopresentado";

    /// <summary>
    /// Hora del llamado: solo si realmente hubo un llamado. Para datos históricos
    /// se usa también el estado y la cantidad de llamados registrados.
    /// </summary>
    private static DateTime? FechaLlamadoVisible(Turno t)
    {
        var estado = NormalizarEstado(t.Estado);
        var hubo = EstadoConLlamado(t.Estado)
            || (estado is "cancelado" or "transferido" && t.CantidadLlamados > 0);

        return hubo ? FechaEvento(t.DfechaLlamadoEn) : null;
    }

    /// <summary>Hora de inicio: solo cuando el turno llegó a atención.</summary>
    private static DateTime? FechaInicioVisible(Turno t)
    {
        var estado = NormalizarEstado(t.Estado);
        return estado is "enatencion" or "atendido"
            ? FechaEvento(t.DfechaInicioAtencionEn)
            : null;
    }

    /// <summary>
    /// Hora de fin (cierre del turno): al finalizar la atención, transferir,
    /// marcar como no presentado o cancelar.
    /// </summary>
    private static DateTime? FechaFinVisible(Turno t)
    {
        var estado = NormalizarEstado(t.Estado);
        if (estado is not ("atendido" or "transferido" or "nopresentado" or "cancelado"))
            return null;

        var fin = FechaEvento(t.DfechaFinalizadoEn);

        // En datos históricos, los turnos no presentados/cancelados guardaron
        // como "fin" la misma hora de llegada (marca fantasma). Un cierre real
        // siempre ocurre después de la llegada, así que se descarta ese caso.
        if (fin.HasValue && fin.Value <= t.DfechaCreadoEn)
            return null;

        return fin;
    }
}
