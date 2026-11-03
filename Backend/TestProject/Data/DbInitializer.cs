using SGVTI.Core.Entities;
using SGVTI.Core.Enums;

namespace SGVTI.Data;

/// <summary>
/// Inicializador de la base de datos con datos semilla de demostración.
/// </summary>
public static class DbInitializer
{
    public static async Task InitializeAsync(SgvtiDbContext context)
    {
        // Crea la base de datos SQLite y las tablas si aún no existen
        await context.Database.EnsureCreatedAsync();

        if (context.Visitantes.Any())
        {
            return; // Ya contiene datos
        }

        var visitantes = new List<Visitante>
        {
            new()
            {
                Documento = "V-18452136",
                Nombres = "Carlos Eduardo",
                Apellidos = "Mendoza Pérez",
                Telefono = "0414-1234567",
                CorreoElectronico = "carlos.mendoza@example.com",
                FechaCreacion = DateTime.UtcNow.AddHours(-3)
            },
            new()
            {
                Documento = "V-22145896",
                Nombres = "Mariana Isabel",
                Apellidos = "Rojas Suárez",
                Telefono = "0424-7654321",
                CorreoElectronico = "mariana.rojas@example.com",
                FechaCreacion = DateTime.UtcNow.AddHours(-2)
            },
            new()
            {
                Documento = "V-15784963",
                Nombres = "José Ramón",
                Apellidos = "González Silva",
                Telefono = "0412-9876543",
                CorreoElectronico = "jose.gonzalez@example.com",
                FechaCreacion = DateTime.UtcNow.AddHours(-1)
            }
        };

        await context.Visitantes.AddRangeAsync(visitantes);
        await context.SaveChangesAsync();

        var hoy = DateOnly.FromDateTime(DateTime.UtcNow);

        var turnos = new List<TurnoAtencion>
        {
            new()
            {
                Numero = 1,
                Codigo = "T-001",
                FechaTurno = hoy,
                VisitanteId = visitantes[0].Id,
                Sala = "Sala 01 - Asuntos Individuales",
                MotivoVisita = "Asesoría laboral y cálculo de prestaciones",
                Prioridad = false,
                Estado = EstadoTurno.Atendido,
                HoraLlamado = DateTime.UtcNow.AddMinutes(-50),
                HoraInicioAtencion = DateTime.UtcNow.AddMinutes(-48),
                HoraFinalizacion = DateTime.UtcNow.AddMinutes(-20),
                Funcionario = "Lic. Andrea Gutiérrez",
                FechaCreacion = DateTime.UtcNow.AddHours(-2)
            },
            new()
            {
                Numero = 2,
                Codigo = "T-002",
                FechaTurno = hoy,
                VisitanteId = visitantes[1].Id,
                Sala = "Sala 02 - Reclamos",
                MotivoVisita = "Reclamo por despido injustificado",
                Prioridad = true,
                Estado = EstadoTurno.EnAtencion,
                HoraLlamado = DateTime.UtcNow.AddMinutes(-15),
                HoraInicioAtencion = DateTime.UtcNow.AddMinutes(-12),
                Funcionario = "Abg. Roberto Carrillo",
                FechaCreacion = DateTime.UtcNow.AddHours(-1)
            },
            new()
            {
                Numero = 3,
                Codigo = "T-003",
                FechaTurno = hoy,
                VisitanteId = visitantes[2].Id,
                Sala = "Sala 02 - Reclamos",
                MotivoVisita = "Audiencia de conciliación",
                Prioridad = false,
                Estado = EstadoTurno.EnEspera,
                FechaCreacion = DateTime.UtcNow.AddMinutes(-30)
            }
        };

        await context.TurnosAtencion.AddRangeAsync(turnos);
        await context.SaveChangesAsync();
    }
}

