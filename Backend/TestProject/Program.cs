using System.Reflection;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi;
using SGVTI.Data;
using SGVTI.Middleware;
using SGVTI.Repositories.Implementations;
using SGVTI.Repositories.Interfaces;
using SGVTI.Services.Implementations;
using SGVTI.Services.Interfaces;

var builder = WebApplication.CreateBuilder(args);

// =========================================================================
// 1. Configuración de Controladores y Serialización JSON
// =========================================================================
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Serializa los Enums como cadenas de texto descriptivas (ej. "EnEspera", "Llamado")
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

// =========================================================================
// 2. Persistencia con EF Core y SQLite
// =========================================================================
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Data Source=sgvti.db";

builder.Services.AddDbContext<SgvtiDbContext>(options =>
{
    options.UseSqlite(connectionString);
});

// =========================================================================
// 3. Inyección de Dependencias (Capa de Datos, Repositorios y Servicios)
// =========================================================================
// Repositorios y Unidad de Trabajo
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped<IVisitanteRepository, VisitanteRepository>();
builder.Services.AddScoped<ITurnoAtencionRepository, TurnoAtencionRepository>();

// Servicios de Lógica de Negocio
builder.Services.AddScoped<IVisitanteService, VisitanteService>();
builder.Services.AddScoped<ITurnoAtencionService, TurnoAtencionService>();

// =========================================================================
// 4. Configuración de CORS (para clientes web como React / Vite / Angular)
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
// 5. Configuración de Documentación Swagger / OpenAPI
// =========================================================================
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "SGVTI API - Sistema de Registro y Control de Visitantes y Turnos",
        Version = "v1",
        Description = "Backend profesional para la gestión de ciudadanos, turnos de espera, paneles de llamados para funcionarios y pantallas públicas de sala.",
        Contact = new OpenApiContact
        {
            Name = "Equipo de Arquitectura SGVTI",
            Email = "arquitectura@sgvti.local"
        }
    });

    // Incluye comentarios XML generados si el archivo existe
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
// 7. Pipeline de Middleware HTTP
// =========================================================================
app.UseMiddleware<GlobalExceptionHandlerMiddleware>();

if (app.Environment.IsDevelopment() || true) // Permitir Swagger para pruebas interactivas
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "SGVTI API v1");
        c.RoutePrefix = "swagger";
        c.DocumentTitle = "SGVTI API - Documentación Swagger";
    });

    // Redirige la raíz "/" automáticamente a la interfaz interactiva de Swagger
    app.MapGet("/", () => Results.Redirect("/swagger")).ExcludeFromDescription();
}

app.UseHttpsRedirection();

app.UseCors("AllowAll");

app.UseAuthorization();

app.MapControllers();

app.Run();
