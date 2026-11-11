using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SGVTI.Data.Persistence;
using SGVTI.Data.Repositories;
using SGVTI.Domain.Abstractions;

namespace SGVTI.Data;

/// <summary>
/// Registro modular de la capa Data (DbContext y Repositorios)
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddDataPersistence(this IServiceCollection services, string connectionString)
    {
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

        return services;
    }
}

