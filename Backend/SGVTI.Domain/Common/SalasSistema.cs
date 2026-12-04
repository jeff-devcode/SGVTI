namespace SGVTI.Domain.Common;

/// <summary>
/// Nombres de salas especiales del sistema.
/// </summary>
public static class SalasSistema
{
    /// <summary>
    /// Sala comodín utilizada por los roles que no operan desde una sala de atención.
    /// </summary>
    public const string Otros = "Otros";

    public static bool EsOtros(string? nombre)
    {
        return string.Equals((nombre ?? string.Empty).Trim(), Otros, StringComparison.OrdinalIgnoreCase);
    }
}
