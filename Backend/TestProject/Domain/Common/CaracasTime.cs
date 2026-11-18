using System;

namespace SGVTI.Domain.Common;

/// <summary>
/// Utilidades de zona horaria para el día operativo de Caracas (UTC-4, sin DST).
/// </summary>
public class CaracasTime
{
    private static readonly TimeZoneInfo Zona = ResolverZona();

    /// <summary>Hora de pared de Caracas, con Kind = Unspecified (lista para guardar tal cual).</summary>
    public static DateTime Ahora => 
        TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, Zona);

    /// <summary>Fecha de hoy en Caracas (00:00, Kind = Unspecified).</summary>
    public static DateTime Hoy => Ahora.Date;

    /// <summary>Convierte una marca UTC a hora de pared de Caracas.</summary>
    public static DateTime ACaracas(DateTime utc)
    {
        var valor = utc.Kind == DateTimeKind.Local
            ? utc.ToUniversalTime()
            : DateTime.SpecifyKind(utc, DateTimeKind.Utc);
        
        return TimeZoneInfo.ConvertTimeFromUtc(valor, Zona);
    }

    private static TimeZoneInfo ResolverZona()
    {   
        try
        {
            return TimeZoneInfo.FindSystemTimeZoneById("America/Caracas");
        }
        catch (TimeZoneNotFoundException)
        {
            // Venezuela no aplica horario de verano: UTC-4 fijo.
            return TimeZoneInfo.CreateCustomTimeZone(
                "America/Caracas", TimeSpan.FromHours(-4),
                "America/Caracas", "America/Caracas"
            );
        }
    }
}

