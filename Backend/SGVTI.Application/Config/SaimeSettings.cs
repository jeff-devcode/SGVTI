namespace SGVTI.Application.Config;

/// <summary>
/// Configuración de la integración con la API externa SAIME.
/// El token se toma de variables de entorno / .env (nunca de appsettings.json).
/// </summary>
public sealed class SaimeSettings
{
    public string BaseUrl { get; set; } = string.Empty;
    public string Token { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 10;
    public int CacheMinutes { get; set; } = 5;
}
