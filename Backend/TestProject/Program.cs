using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using SGVTI.Application.UseCases.Auth;
using SGVTI.Application.UseCases.EstadosTurno;
using SGVTI.Application.UseCases.Funcionarios;
using SGVTI.Application.UseCases.Profile;
using SGVTI.Application.UseCases.Roles;
using SGVTI.Application.UseCases.Salas;
using SGVTI.Application.UseCases.TiposAtencion;
using SGVTI.Application.UseCases.Turnos;
using SGVTI.Application.UseCases.Visitantes;
using SGVTI.Application.UseCases.Visitas;
using SGVTI.Data.Persistence;
using SGVTI.Data.Repositories;
using SGVTI.Domain.Abstractions;
using SGVTI.WebApi;
using SGVTI.WebApi.Middleware;
using SGVTI.WebApi.Services;

// Soporte para timestamp without time zone en PostgreSQL con Npgsql
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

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
// 2. Contexto HTTP, Usuario Actual y Persistencia con EF Core
// =========================================================================
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? builder.Configuration.GetConnectionString("PostgresConnection");

builder.Services.AddDbContext<ApplicationDbContext>(options =>
{
    options.UseNpgsql(connectionString);
});

// =========================================================================
// 3. Inyección de Dependencias — Repositorios (Data) y Casos de Uso (Application)
// =========================================================================
// Repositorios de datos
builder.Services.AddScoped<IFuncionarioRepository, FuncionarioRepository>();

// Casos de uso del dominio SGVTI
builder.Services.AddScoped<IRolService, RolService>();
builder.Services.AddScoped<ISalaService, SalaService>();
builder.Services.AddScoped<ITipoAtencionService, TipoAtencionService>();
builder.Services.AddScoped<IEstadoTurnoService, EstadoTurnoService>();
builder.Services.AddScoped<IFuncionarioService, FuncionarioService>();
builder.Services.AddScoped<IVisitanteService, VisitanteService>();
builder.Services.AddScoped<IVisitaService, VisitaService>();
builder.Services.AddScoped<ITurnoService, TurnoService>();

// Servicios de Seguridad, Autenticación y Perfil
builder.Services.AddSingleton<IPasswordHashService, PasswordHashService>();
builder.Services.AddSingleton<ITokenService, JwtTokenService>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IProfileService, ProfileService>();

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
app.UseAuthorization();

// Documentación interactiva Swagger y Scalar activa en WebApi
app.UseDocumentation(pathBase);

app.MapControllers();

app.Run();
