using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Extensions.Options;
using SGVTI.Application.Config;
using SGVTI.Application.UseCases.Auth;
using SGVTI.Application.UseCases.EstadosTurno;
using SGVTI.Application.UseCases.Funcionarios;
using SGVTI.Application.UseCases.PreguntasSeguridad;
using SGVTI.Application.UseCases.Profile;
using SGVTI.Application.UseCases.Roles;
using SGVTI.Application.UseCases.Saime;
using SGVTI.Application.UseCases.Salas;
using SGVTI.Application.UseCases.TiposAtencion;
using SGVTI.Application.UseCases.Turnos;
using SGVTI.Application.UseCases.Visitantes;
using SGVTI.Application.UseCases.Visitas;
using SGVTI.Data;
using SGVTI.Domain.Abstractions;
using SGVTI.WebApi;
using SGVTI.WebApi.Middleware;
using SGVTI.WebApi.Realtime;
using SGVTI.WebApi.Services;

// Soporte para timestamp without time zone en PostgreSQL con Npgsql
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

// =========================================================================
// 0. Carga automática de Variables de Entorno desde archivo .env (si existe)
// =========================================================================
var envCandidates = new[]
{
    Path.Combine(Directory.GetCurrentDirectory(), ".env"),
    Path.Combine(AppContext.BaseDirectory, ".env"),
    Path.Combine(Directory.GetCurrentDirectory(), "Backend", "TestProject", ".env")
};

foreach (var envFile in envCandidates)
{
    if (File.Exists(envFile))
    {
        foreach (var line in File.ReadAllLines(envFile))
        {
            var trimmed = line.Trim();
            if (string.IsNullOrWhiteSpace(trimmed) || trimmed.StartsWith("#")) continue;
            var parts = trimmed.Split('=', 2);
            if (parts.Length == 2)
            {
                var key = parts[0].Trim();
                var value = parts[1].Trim();
                if ((value.StartsWith("\"") && value.EndsWith("\"")) ||
                    (value.StartsWith("'") && value.EndsWith("'")))
                {
                    value = value[1..^1];
                }
                Environment.SetEnvironmentVariable(key, value);
            }
        }
        break;
    }
}

var builder = WebApplication.CreateBuilder(args);

// =========================================================================
// 1. Controladores y Serialización JSON
// =========================================================================
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

// =========================================================================
// 2. Contexto de Usuario Actual y Persistencia Data (EF Core + Repositorios)
// =========================================================================
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration.GetConnectionString("PostgresConnection")
    ?? throw new InvalidOperationException("Falta la cadena de conexión a la base de datos.");

// Registro modular de persistencia (ApplicationDbContext + Repositorios de Dominio)
builder.Services.AddDataPersistence(connectionString);

// =========================================================================
// 3. Casos de Uso del Dominio SGVTI (Capa Application)
// =========================================================================
builder.Services.AddScoped<IRolService, RolService>();
builder.Services.AddScoped<ISalaService, SalaService>();
builder.Services.AddScoped<ITipoAtencionService, TipoAtencionService>();
builder.Services.AddScoped<IEstadoTurnoService, EstadoTurnoService>();
builder.Services.AddScoped<IFuncionarioService, FuncionarioService>();
builder.Services.AddScoped<IVisitanteService, VisitanteService>();
builder.Services.AddScoped<IVisitaService, VisitaService>();
builder.Services.AddScoped<ITurnoService, TurnoService>();



// Servicios de Seguridad, Autenticación y Perfil
builder.Services.AddMemoryCache();
builder.Services.AddSingleton<IPasswordHashService, PasswordHashService>();
builder.Services.AddSingleton<ITokenService, JwtTokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IPasswordRecoveryService, PasswordRecoveryService>();
builder.Services.AddScoped<IProfileService, ProfileService>();
builder.Services.AddScoped<IPreguntaSeguridadService, PreguntaSeguridadService>();
builder.Services.AddScoped<IFuncionarioPreguntaSeguridadService, FuncionarioPreguntaSeguridadService>();

// =========================================================================
// 3.1 Integración con la API externa SAIME
// =========================================================================
builder.Services.Configure<SaimeSettings>(builder.Configuration.GetSection("SaimeSettings"));

builder.Services.AddHttpClient(SaimeService.ClientName, (sp, client) =>
{
    var settings = sp.GetRequiredService<IOptions<SaimeSettings>>().Value;

    if (string.IsNullOrWhiteSpace(settings.BaseUrl))
        throw new InvalidOperationException("Falta configurar SaimeSettings:BaseUrl.");

    client.BaseAddress = new Uri(settings.BaseUrl.TrimEnd('/') + "/");
    client.Timeout = TimeSpan.FromSeconds(settings.TimeoutSeconds > 0 ? settings.TimeoutSeconds : 10);
});

builder.Services.AddScoped<ISaimeService, SaimeService>();

// =========================================================================
// 3.2 Tiempo real (SignalR) — incluido en el framework, sin NuGet
// =========================================================================
builder.Services.AddSignalR()
    .AddJsonProtocol(options =>
    {
        options.PayloadSerializerOptions.PropertyNamingPolicy = 
            System.Text.Json.JsonNamingPolicy.CamelCase;

        options.PayloadSerializerOptions.DefaultIgnoreCondition = 
            JsonIgnoreCondition.WhenWritingNull; 
    });

builder.Services.AddSingleton<ITurnoNotifier, TurnoNotifier>();


// =========================================================================
// 4. Configuración de CORS
// =========================================================================
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// =========================================================================
// 5. Documentación Interactiva Swagger y Scalar (Capa WebApi)
// =========================================================================
builder.Services.AddDocumentationServices();

var app = builder.Build();

// =========================================================================
// 6. Pipeline HTTP, Middleware y Subruta (PathBase)
// =========================================================================
// Soporte para proxy inverso Nginx (Headers X-Forwarded-*)
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost
});

// Subruta base para toda la API y blindaje contra accesos fuera del prefijo
var pathBase = builder.Configuration["PathBase"] ?? "/sgvti/api";
if (!string.IsNullOrEmpty(pathBase))
{
    app.UsePathBase(pathBase);
    app.UseWebSockets();

    // Blindaje: Rechazar peticiones que no pasen por la subruta base configurada
    app.Use(async (context, next) =>
    {
        if (string.IsNullOrEmpty(context.Request.PathBase))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }
        await next();
    });
}

// Middlewares de WebApi
app.UseMiddleware<GlobalExceptionHandlerMiddleware>();
app.UseCors("AllowAll");
app.UseMiddleware<JwtAuthenticationMiddleware>();
app.UseMiddleware<ExhortacionPreguntasSeguridadMiddleware>();
app.UseAuthorization();

// Documentación interactiva Swagger y Scalar activa en WebApi
app.UseDocumentation(pathBase);

app.MapControllers();
app.MapHub<TurnosHub>("/hubs/turnos");

app.Run();
