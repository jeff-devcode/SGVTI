using System;
using SGVTI.Application.DTOs.Turnos;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Turnos;

/// <summary>
/// Abstracción de notificaciones en tiempo real.
/// Application no conoce SignalR; solo esta interfaz.
/// </summary>
public interface ITurnoNotifier
{
    Task NotificarTurnoCreadoAsync(
        TurnoResponseDto turno,
        CancellationToken cancellationToken = default
    );

    Task NotificarTurnoActualizadoAsync(
        TurnoResponseDto turno,
        CancellationToken cancellationToken = default
    );
}
