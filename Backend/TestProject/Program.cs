using System.Reflection;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;
using Scalar.AspNetCore;
using SGVTI.Data;
using SGVTI.Middleware;
using SGVTI.Repositories.Implementations;
using SGVTI.Repositories.Interfaces;
using SGVTI.Services.Implementations;
using SGVTI.Services.Interfaces;
using SGVTI.Services.Postgres.Interfaces;
using SGVTI.Services.Postgres.Implementations;

// Soporte para timestamp without time zone en PostgreSQL con Npgsql
AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

var builder = WebApplication.CreateBuilder(args);

// =========================================================================
// 1. Configuración de Controladores y Serialización JSON
// =========================================================================
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

// =========================================================================
// 2. Persistencia con EF Core — SQLite (legado) + PostgreSQL (producción)
// =========================================================================
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=sgvti.db";

builder.Services.AddDbContext<SgvtiDbContext>(options =>
{
    options.UseSqlite(connectionString);
});

// PostgreSQL — mapeo 1:1 a esquema sgvti existente (SIN EnsureCreated / SIN Migrate)
builder.Services.AddDbContext<SgvtiPostgresDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("PostgresConnection")
    )
);

// =========================================================================
// 3. Inyección de Dependencias (Capa de Datos, Repositorios y Servicios)
// =========================================================================
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped<IVisitanteRepository, VisitanteRepository>();
builder.Services.AddScoped<ITurnoAtencionRepository, TurnoAtencionRepository>();

builder.Services.AddScoped<IVisitanteService, VisitanteService>();
builder.Services.AddScoped<ITurnoAtencionService, TurnoAtencionService>();

// Servicios PostgreSQL
builder.Services.AddScoped<IRolPgService, RolPgService>();
builder.Services.AddScoped<IEstadoTurnoPgService, EstadoTurnoPgService>();
builder.Services.AddScoped<ISalaPgService, SalaPgService>();
builder.Services.AddScoped<ITipoAtencionPgService, TipoAtencionPgService>();
builder.Services.AddScoped<IFuncionarioPgService, FuncionarioPgService>();
builder.Services.AddScoped<IVisitantePgService, VisitantePgService>();
builder.Services.AddScoped<IVisitaPgService, VisitaPgService>();
builder.Services.AddScoped<ITurnoPgService, TurnoPgService>();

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
// 5. Configuración de OpenAPI 3.1.0 (Nativo .NET 10 + Swashbuckle + Scalar)
// =========================================================================
// Generador nativo de especificaciones OpenAPI 3.1.0 de ASP.NET Core
builder.Services.AddOpenApi("v1", options =>
{
    options.AddDocumentTransformer((document, context, cancellationToken) =>
    {
        document.Info.Title = "SGVTI API - Sistema de Registro y Control de Visitantes y Turnos";
        document.Info.Version = "v1 (OpenAPI 3.1.0)";
        document.Info.Description = "Especificación nativa OpenAPI 3.1.0 para la gestión de visitantes y turnos de atención de las Inspectorías del Trabajo.";
        return Task.CompletedTask;
    });
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "SGVTI API - Sistema de Registro y Control de Visitantes y Turnos",
        Version = "v1",
        Description = "Backend profesional para la gestión de ciudadanos y turnos de atención."
    });

    var xmlFilename = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFilename);
    if (File.Exists(xmlPath))
    {
        options.IncludeXmlComments(xmlPath);
    }
});

var app = builder.Build();

// =========================================================================
// 6. Inicialización de Base de Datos y Datos Semilla
// =========================================================================
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var logger = services.GetRequiredService<ILogger<Program>>();
    try
    {
        var dbContext = services.GetRequiredService<SgvtiDbContext>();
        await DbInitializer.InitializeAsync(dbContext);
        logger.LogInformation("Base de datos SQLite inicializada y verificada exitosamente.");
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Ocurrió un error al inicializar la base de datos SQLite.");
    }
}

// =========================================================================
// 7. Pipeline de Middleware y Configuración de Subruta (PathBase)
// =========================================================================

// Soporte para proxy inverso Nginx (Headers X-Forwarded-*)
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto | ForwardedHeaders.XForwardedHost
});

// 2. Establecer la subruta base para toda la API y blindar contra accesos fuera del prefijo
var pathBase = builder.Configuration["PathBase"] ?? "/sgvti/api";
if (!string.IsNullOrEmpty(pathBase))
{
    app.UsePathBase(pathBase);

    // Blindaje: Rechazar inmediatamente con 404 cualquier petición que no provenga de /sgvti/api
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

app.UseMiddleware<GlobalExceptionHandlerMiddleware>();
app.UseCors("AllowAll");
app.UseAuthorization();

// 1. Endpoint nativo OpenAPI 3.1.0 (/openapi/v1.json)
app.MapOpenApi();

// 2. Interfaz interactiva Scalar (optimizada y moderna para OpenAPI 3.1.0 en /scalar/v1)
app.MapScalarApiReference(options =>
{
    options.Title = "SGVTI API - Pruebas Interactivas (OpenAPI 3.1.0)";
    options.Theme = ScalarTheme.Purple;
});

// 3. Swagger UI clásico apuntando al documento OpenAPI 3.1.0
app.UseSwagger();
app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint($"{pathBase}/openapi/v1.json", "SGVTI API (OpenAPI 3.1.0)");
    c.RoutePrefix = "swagger";
    c.DocumentTitle = "SGVTI API - Swagger UI (OpenAPI 3.1.0)";
});

// Redirección de la raíz del prefijo (/sgvti/api) hacia Scalar API Reference
app.MapGet("/", (HttpContext context) => Results.Redirect($"{context.Request.PathBase}/scalar/v1"))
   .ExcludeFromDescription();

app.MapControllers();

app.Run();
