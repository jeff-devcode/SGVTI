using Microsoft.AspNetCore.SignalR;
using SGVTI.Application.DTOs.Turnos;
using SGVTI.Application.UseCases.Turnos;
using SGVTI.Domain.Entities;

namespace SGVTI.WebApi.Realtime;

public sealed class TurnoNotifier : ITurnoNotifier
{
    private readonly IHubContext<TurnosHub> _hub;
    private readonly ILogger<TurnoNotifier> _logger;

    public TurnoNotifier(
        IHubContext<TurnosHub> hub,
        ILogger<TurnoNotifier> logger
    )
    {
        _hub = hub;
        _logger = logger;
    }

    public async Task NotificarTurnoCreadoAsync(
        TurnoResponseDto turno,
        CancellationToken cancellationToken = default
    )
    {
        await NotificarStaffAsync("turno:creado", turno, cancellationToken);
        await NotificarPantallaAsync(turno, cancellationToken);
    }

    public async Task NotificarTurnoActualizadoAsync(
        TurnoResponseDto turno,
        CancellationToken cancellationToken = default
    )
    {
        await NotificarStaffAsync("turno:actualizado", turno, cancellationToken);
        await NotificarPantallaAsync(turno, cancellationToken);
    }

    private async Task NotificarStaffAsync(
        string evento,
        TurnoResponseDto turno,
        CancellationToken cancellationToken
    )
    {
        try
        {
            await _hub.Clients
                .Groups(TurnosHub.GrupoOperadores, TurnosHub.GrupoSala(turno.SalaId))
                .SendAsync(evento, turno, cancellationToken);
        }
        catch (Exception ex)
        {
            // Un fallo de difusión nunca debe romper la operación de negocio.
            _logger.LogError(
                ex,
                "No se pudo notificar a operadores el turno {Codigo}",
                turno.Scodigo
            );
        }        
    }

    private async Task NotificarPantallaAsync(
        TurnoResponseDto turno,
        CancellationToken cancellationToken
    )
    {
        try
        {
            await _hub.Clients
                .Group(TurnosHub.GrupoPantalla)
                .SendAsync("pantalla:actualizada", ToPublico(turno), cancellationToken);
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "No se pudo actualizar la pantalla pública con el turno {Codigo}",
                turno.Scodigo
            );
        }
    }

    private static TurnoPublicoDto ToPublico(TurnoResponseDto t) => new()
    {
        IdTurno = t.IdTurno,
        SalaId = t.SalaId,
        Nnumero = t.Nnumero,
        Scodigo = t.Scodigo,
        NombreSala = t.NombreSala,
        Estado = t.Estado,
        Sprioridad = t.Sprioridad,
        NombreVisitante = t.NombreVisitante,
        DocumentoVisitante = t.DocumentoVisitante,
        SaliasFuncionario = t.SaliasFuncionario,
        DfechaCreadoEn = t.DfechaCreadoEn,
        DfechaLlamadoEn = t.DfechaLlamadoEn
    };
}
