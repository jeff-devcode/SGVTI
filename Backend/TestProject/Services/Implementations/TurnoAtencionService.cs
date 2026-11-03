using SGVTI.Core.Entities;
using SGVTI.Core.Enums;
using SGVTI.DTOs.Common;
using SGVTI.DTOs.Turnos;
using SGVTI.Repositories.Interfaces;
using SGVTI.Services.Interfaces;

namespace SGVTI.Services.Implementations;

public class TurnoAtencionService : ITurnoAtencionService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<TurnoAtencionService> _logger;

    public TurnoAtencionService(IUnitOfWork unitOfWork, ILogger<TurnoAtencionService> logger)
    {
        _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task<ApiResponse<TurnoResponseDto>> GetByIdAsync(long id, CancellationToken cancellationToken = default)
    {
        var turno = await _unitOfWork.Turnos.GetWithVisitanteAsync(id, cancellationToken);
        if (turno == null)
        {
            return ApiResponse<TurnoResponseDto>.Fail($"No se encontró el turno con ID {id}.");
        }

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno));
    }

    public async Task<ApiResponse<IReadOnlyList<TurnoResponseDto>>> GetTurnosDelDiaAsync(
        DateOnly? fecha = null,
        string? sala = null,
        EstadoTurno? estado = null,
        CancellationToken cancellationToken = default)
    {
        var targetFecha = fecha ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var turnos = await _unitOfWork.Turnos.GetTurnosDelDiaAsync(targetFecha, sala, estado, cancellationToken);
        var dtos = turnos.Select(MapToDto).ToList();
        return ApiResponse<IReadOnlyList<TurnoResponseDto>>.Ok(dtos);
    }

    public async Task<ApiResponse<IReadOnlyList<TurnoResponseDto>>> GetColaEsperaAsync(
        string? sala = null,
        CancellationToken cancellationToken = default)
    {
        var turnos = await _unitOfWork.Turnos.GetColaEsperaAsync(sala, cancellationToken);
        var dtos = turnos.Select(MapToDto).ToList();
        return ApiResponse<IReadOnlyList<TurnoResponseDto>>.Ok(dtos);
    }

    public async Task<ApiResponse<IReadOnlyList<TurnoPublicoDto>>> GetPantallaPublicaAsync(
        int limite = 10,
        CancellationToken cancellationToken = default)
    {
        var turnos = await _unitOfWork.Turnos.GetTurnosParaPantallaPublicaAsync(limite, cancellationToken);

        var dtos = turnos.Select(t => new TurnoPublicoDto
        {
            Codigo = t.Codigo,
            Sala = t.Sala,
            Estado = t.Estado.ToString(),
            HoraLlamado = t.HoraLlamado,
            Prioridad = t.Prioridad
        }).ToList();

        return ApiResponse<IReadOnlyList<TurnoPublicoDto>>.Ok(dtos);
    }

    public async Task<ApiResponse<ResumenDiarioDto>> GetResumenDiarioAsync(
        DateOnly? fecha = null,
        CancellationToken cancellationToken = default)
    {
        var targetFecha = fecha ?? DateOnly.FromDateTime(DateTime.UtcNow);
        var turnos = await _unitOfWork.Turnos.GetTurnosDelDiaAsync(targetFecha, cancellationToken: cancellationToken);

        var resumen = new ResumenDiarioDto
        {
            Fecha = targetFecha,
            TotalTurnos = turnos.Count,
            EnEspera = turnos.Count(t => t.Estado == EstadoTurno.EnEspera),
            Llamados = turnos.Count(t => t.Estado == EstadoTurno.Llamado),
            EnAtencion = turnos.Count(t => t.Estado == EstadoTurno.EnAtencion),
            Atendidos = turnos.Count(t => t.Estado == EstadoTurno.Atendido),
            NoPresentados = turnos.Count(t => t.Estado == EstadoTurno.NoPresentado),
            Cancelados = turnos.Count(t => t.Estado == EstadoTurno.Cancelado),
            TurnosPorSala = turnos
                .GroupBy(t => t.Sala)
                .ToDictionary(g => g.Key, g => g.Count())
        };

        return ApiResponse<ResumenDiarioDto>.Ok(resumen);
    }

    public async Task<ApiResponse<TurnoResponseDto>> RegistrarTurnoAsync(
        TurnoCreateDto dto,
        CancellationToken cancellationToken = default)
    {
        Visitante? visitante = null;

        // 1. Identificar o registrar al visitante
        if (dto.VisitanteId.HasValue && dto.VisitanteId.Value > 0)
        {
            visitante = await _unitOfWork.Visitantes.GetByIdAsync(dto.VisitanteId.Value, cancellationToken);
            if (visitante == null)
            {
                return ApiResponse<TurnoResponseDto>.Fail($"El visitante con ID {dto.VisitanteId} no existe.");
            }
        }
        else if (!string.IsNullOrWhiteSpace(dto.Documento))
        {
            var cleanDoc = dto.Documento.Trim().ToUpperInvariant();
            visitante = await _unitOfWork.Visitantes.GetByDocumentoAsync(cleanDoc, cancellationToken);

            if (visitante == null)
            {
                if (string.IsNullOrWhiteSpace(dto.Nombres) || string.IsNullOrWhiteSpace(dto.Apellidos))
                {
                    return ApiResponse<TurnoResponseDto>.Fail("Debe suministrar nombres y apellidos para registrar un nuevo visitante.");
                }

                visitante = new Visitante
                {
                    Documento = cleanDoc,
                    Nombres = dto.Nombres.Trim(),
                    Apellidos = dto.Apellidos.Trim(),
                    Telefono = dto.Telefono?.Trim(),
                    CorreoElectronico = dto.CorreoElectronico?.Trim().ToLowerInvariant(),
                    FechaCreacion = DateTime.UtcNow
                };

                await _unitOfWork.Visitantes.AddAsync(visitante, cancellationToken);
                await _unitOfWork.CompleteAsync(cancellationToken);
            }
        }
        else
        {
            return ApiResponse<TurnoResponseDto>.Fail("Debe especificar un VisitanteId o los datos de identificación del visitante.");
        }

        // 2. Generar numeración y correlativo diario
        var hoy = DateOnly.FromDateTime(DateTime.UtcNow);
        var siguienteNumero = await _unitOfWork.Turnos.GetSiguienteNumeroAsync(hoy, dto.Sala.Trim(), cancellationToken);
        var codigoTurno = $"T-{siguienteNumero:D3}";

        var turno = new TurnoAtencion
        {
            Numero = siguienteNumero,
            Codigo = codigoTurno,
            FechaTurno = hoy,
            VisitanteId = visitante.Id,
            Sala = dto.Sala.Trim(),
            MotivoVisita = dto.MotivoVisita.Trim(),
            Prioridad = dto.Prioridad,
            Estado = EstadoTurno.EnEspera,
            Observaciones = dto.Observaciones?.Trim(),
            FechaCreacion = DateTime.UtcNow
        };

        await _unitOfWork.Turnos.AddAsync(turno, cancellationToken);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Turno {Codigo} emitido para visitante {Doc} en {Sala}", turno.Codigo, visitante.Documento, turno.Sala);

        // Asociar visitante para mapear la respuesta completa
        turno.Visitante = visitante;

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno), $"Turno {turno.Codigo} registrado con éxito.");
    }

    public async Task<ApiResponse<TurnoResponseDto>> LlamarTurnoAsync(
        long id,
        TurnoLlamarDto dto,
        CancellationToken cancellationToken = default)
    {
        var turno = await _unitOfWork.Turnos.GetWithVisitanteAsync(id, cancellationToken);
        if (turno == null)
        {
            return ApiResponse<TurnoResponseDto>.Fail($"No se encontró el turno con ID {id}.");
        }

        turno.Estado = EstadoTurno.Llamado;
        turno.HoraLlamado = DateTime.UtcNow;
        turno.Funcionario = dto.Funcionario.Trim();

        if (!string.IsNullOrWhiteSpace(dto.Observaciones))
        {
            turno.Observaciones = AppendObservacion(turno.Observaciones, $"[Llamado]: {dto.Observaciones.Trim()}");
        }

        _unitOfWork.Turnos.Update(turno);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Turno {Codigo} llamado por funcionario {Func}", turno.Codigo, turno.Funcionario);

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno), $"Turno {turno.Codigo} convocado exitosamente.");
    }

    public async Task<ApiResponse<TurnoResponseDto>> IniciarAtencionAsync(
        long id,
        string? funcionario,
        CancellationToken cancellationToken = default)
    {
        var turno = await _unitOfWork.Turnos.GetWithVisitanteAsync(id, cancellationToken);
        if (turno == null)
        {
            return ApiResponse<TurnoResponseDto>.Fail($"No se encontró el turno con ID {id}.");
        }

        turno.Estado = EstadoTurno.EnAtencion;
        turno.HoraInicioAtencion = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(funcionario))
        {
            turno.Funcionario = funcionario.Trim();
        }

        _unitOfWork.Turnos.Update(turno);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Atención iniciada para el turno {Codigo}", turno.Codigo);

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno), $"Atención del turno {turno.Codigo} iniciada.");
    }

    public async Task<ApiResponse<TurnoResponseDto>> FinalizarAtencionAsync(
        long id,
        string? observaciones,
        CancellationToken cancellationToken = default)
    {
        var turno = await _unitOfWork.Turnos.GetWithVisitanteAsync(id, cancellationToken);
        if (turno == null)
        {
            return ApiResponse<TurnoResponseDto>.Fail($"No se encontró el turno con ID {id}.");
        }

        turno.Estado = EstadoTurno.Atendido;
        turno.HoraFinalizacion = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(observaciones))
        {
            turno.Observaciones = AppendObservacion(turno.Observaciones, $"[Finalizado]: {observaciones.Trim()}");
        }

        _unitOfWork.Turnos.Update(turno);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Turno {Codigo} finalizado con estado Atendido", turno.Codigo);

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno), $"Turno {turno.Codigo} completado con éxito.");
    }

    public async Task<ApiResponse<TurnoResponseDto>> RegistrarNoPresentadoAsync(
        long id,
        string? observaciones,
        CancellationToken cancellationToken = default)
    {
        var turno = await _unitOfWork.Turnos.GetWithVisitanteAsync(id, cancellationToken);
        if (turno == null)
        {
            return ApiResponse<TurnoResponseDto>.Fail($"No se encontró el turno con ID {id}.");
        }

        turno.Estado = EstadoTurno.NoPresentado;
        turno.HoraFinalizacion = DateTime.UtcNow;

        var nota = string.IsNullOrWhiteSpace(observaciones) ? "Ciudadano no acudió al llamado" : observaciones.Trim();
        turno.Observaciones = AppendObservacion(turno.Observaciones, $"[No presentado]: {nota}");

        _unitOfWork.Turnos.Update(turno);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Turno {Codigo} registrado como No Presentado", turno.Codigo);

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno), $"Turno {turno.Codigo} marcado como No Presentado.");
    }

    public async Task<ApiResponse<TurnoResponseDto>> CambiarEstadoAsync(
        long id,
        TurnoCambiarEstadoDto dto,
        CancellationToken cancellationToken = default)
    {
        var turno = await _unitOfWork.Turnos.GetWithVisitanteAsync(id, cancellationToken);
        if (turno == null)
        {
            return ApiResponse<TurnoResponseDto>.Fail($"No se encontró el turno con ID {id}.");
        }

        turno.Estado = dto.NuevoEstado;

        if (!string.IsNullOrWhiteSpace(dto.Funcionario))
        {
            turno.Funcionario = dto.Funcionario.Trim();
        }

        if (!string.IsNullOrWhiteSpace(dto.Observaciones))
        {
            turno.Observaciones = AppendObservacion(turno.Observaciones, $"[{dto.NuevoEstado}]: {dto.Observaciones.Trim()}");
        }

        if (dto.NuevoEstado == EstadoTurno.Llamado && !turno.HoraLlamado.HasValue)
        {
            turno.HoraLlamado = DateTime.UtcNow;
        }
        else if (dto.NuevoEstado == EstadoTurno.EnAtencion && !turno.HoraInicioAtencion.HasValue)
        {
            turno.HoraInicioAtencion = DateTime.UtcNow;
        }
        else if ((dto.NuevoEstado == EstadoTurno.Atendido || dto.NuevoEstado == EstadoTurno.NoPresentado || dto.NuevoEstado == EstadoTurno.Cancelado) && !turno.HoraFinalizacion.HasValue)
        {
            turno.HoraFinalizacion = DateTime.UtcNow;
        }

        _unitOfWork.Turnos.Update(turno);
        await _unitOfWork.CompleteAsync(cancellationToken);

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno), $"Estado del turno {turno.Codigo} actualizado a {dto.NuevoEstado}.");
    }

    public async Task<ApiResponse<TurnoResponseDto>> TransferirSalaAsync(
        long id,
        string nuevaSala,
        string? motivo,
        string? funcionario,
        CancellationToken cancellationToken = default)
    {
        var turno = await _unitOfWork.Turnos.GetWithVisitanteAsync(id, cancellationToken);
        if (turno == null)
        {
            return ApiResponse<TurnoResponseDto>.Fail($"No se encontró el turno con ID {id}.");
        }

        var salaAnterior = turno.Sala;
        var nuevaSalaLimpia = nuevaSala.Trim();

        // Calcular nuevo número correlativo para la nueva sala de destino
        var hoy = DateOnly.FromDateTime(DateTime.UtcNow);
        var nuevoNumero = await _unitOfWork.Turnos.GetSiguienteNumeroAsync(hoy, nuevaSalaLimpia, cancellationToken);

        turno.Sala = nuevaSalaLimpia;
        turno.Numero = nuevoNumero;
        turno.Codigo = $"T-{nuevoNumero:D3}";
        turno.Estado = EstadoTurno.EnEspera;
        turno.HoraLlamado = null;
        turno.HoraInicioAtencion = null;
        turno.HoraFinalizacion = null;

        var detalle = $"Transferido de '{salaAnterior}' a '{nuevaSalaLimpia}'. Motivo: {motivo ?? "Reasignación de trámite"}. Funcionario: {funcionario ?? "N/A"}";
        turno.Observaciones = AppendObservacion(turno.Observaciones, $"[Transferencia]: {detalle}");

        _unitOfWork.Turnos.Update(turno);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Turno {Id} reasignado de {Origen} a {Destino}", id, salaAnterior, nuevaSalaLimpia);

        return ApiResponse<TurnoResponseDto>.Ok(MapToDto(turno), $"Turno reasignado exitosamente a la sala '{nuevaSalaLimpia}' con código {turno.Codigo}.");
    }

    private static string AppendObservacion(string? actual, string nueva)
    {
        if (string.IsNullOrWhiteSpace(actual))
        {
            return nueva;
        }

        return $"{actual} | {nueva}";
    }

    private static TurnoResponseDto MapToDto(TurnoAtencion t)
    {
        return new TurnoResponseDto
        {
            Id = t.Id,
            Numero = t.Numero,
            Codigo = t.Codigo,
            FechaTurno = t.FechaTurno,
            FechaCreacion = t.FechaCreacion,
            HoraLlamado = t.HoraLlamado,
            HoraInicioAtencion = t.HoraInicioAtencion,
            HoraFinalizacion = t.HoraFinalizacion,
            Estado = t.Estado,
            Prioridad = t.Prioridad,
            MotivoVisita = t.MotivoVisita,
            Sala = t.Sala,
            Funcionario = t.Funcionario,
            Observaciones = t.Observaciones,
            VisitanteId = t.VisitanteId,
            DocumentoVisitante = t.Visitante?.Documento ?? string.Empty,
            NombreVisitante = t.Visitante?.NombreCompleto ?? string.Empty
        };
    }
}

