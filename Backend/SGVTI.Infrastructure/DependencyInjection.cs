using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using SGVTI.Application.Abstractions;
using SGVTI.Application.Config;
using SGVTI.Application.UseCases.Auth;
using SGVTI.Application.UseCases.Saime;
using SGVTI.Domain.Abstractions;
using SGVTI.Infrastructure.Caching;
using SGVTI.Infrastructure.ExternalServices;
using SGVTI.Infrastructure.Persistence;
using SGVTI.Infrastructure.Repositories;
using SGVTI.Infrastructure.Security;
using SGVTI.Infrastructure.Time;

namespace SGVTI.Infrastructure;

/// <summary>
/// Registro modular de la capa de infraestructura: persistencia (EF Core),
/// repositorios, seguridad, caché, reloj, transacciones y servicios externos.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? configuration.GetConnectionString("PostgresConnection")
            ?? throw new InvalidOperationException("Falta la cadena de conexión a la base de datos.");

        // Persistencia
        services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString));

        services.AddScoped(typeof(IRepository<,>), typeof(Repository<,>));
        services.AddScoped<IFuncionarioRepository, FuncionarioRepository>();
        services.AddScoped<ITurnoRepository, TurnoRepository>();
        services.AddScoped<IVisitaRepository, VisitaRepository>();
        services.AddScoped<IVisitanteRepository, VisitanteRepository>();
        services.AddScoped<ISalaRepository, SalaRepository>();
        services.AddScoped<ITipoAtencionRepository, TipoAtencionRepository>();
        services.AddScoped<IEstadoTurnoRepository, EstadoTurnoRepository>();
        services.AddScoped<IRolRepository, RolRepository>();
        services.AddScoped<IPreguntaSeguridadRepository, PreguntaSeguridadRepository>();
        services.AddScoped<IFuncionarioPreguntaSeguridadRepository, FuncionarioPreguntaSeguridadRepository>();

        // Transacciones y servicios transversales
        services.AddScoped<ITransactionManager, EfTransactionManager>();
        services.AddSingleton<IClock, SystemClock>();
        services.AddMemoryCache();
        services.AddScoped<ICacheService, MemoryCacheService>();
        services.AddSingleton<IDefaultPasswordProvider, ConfigurationDefaultPasswordProvider>();

        // Seguridad (hashing y JWT)
        services.AddSingleton<IPasswordHashService, PasswordHashService>();
        services.AddSingleton<ITokenService, JwtTokenService>();

        // Integración con la API externa SAIME
        services.Configure<SaimeSettings>(configuration.GetSection("SaimeSettings"));

        services.AddHttpClient(SaimeService.ClientName, (sp, client) =>
        {
            var settings = sp.GetRequiredService<IOptions<SaimeSettings>>().Value;

            if (string.IsNullOrWhiteSpace(settings.BaseUrl))
                throw new InvalidOperationException("Falta configurar SaimeSettings:BaseUrl.");

            client.BaseAddress = new Uri(settings.BaseUrl.TrimEnd('/') + "/");
            client.Timeout = TimeSpan.FromSeconds(settings.TimeoutSeconds > 0 ? settings.TimeoutSeconds : 10);
        });

        services.AddScoped<ISaimeService, SaimeService>();

        return services;
    }
}
