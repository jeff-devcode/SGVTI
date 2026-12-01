using SGVTI.Application.Abstractions;

namespace SGVTI.Infrastructure.Time;

/// <summary>
/// Implementación del reloj basada en la hora UTC del sistema.
/// </summary>
public sealed class SystemClock : IClock
{
    public DateTime UtcNow => DateTime.UtcNow;
}
