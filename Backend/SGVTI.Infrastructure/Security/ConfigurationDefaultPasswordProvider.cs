using Microsoft.Extensions.Configuration;
using SGVTI.Application.Abstractions;

namespace SGVTI.Infrastructure.Security;

/// <summary>
/// Lee la contraseña por defecto desde la configuración de la aplicación.
/// </summary>
public sealed class ConfigurationDefaultPasswordProvider : IDefaultPasswordProvider
{
    private const string DefaultPassword = "Trabajo*2026";

    private readonly IConfiguration _configuration;

    public ConfigurationDefaultPasswordProvider(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public string GetDefaultResetPassword()
        => _configuration["SecuritySettings:DefaultResetPassword"] ?? DefaultPassword;
}
