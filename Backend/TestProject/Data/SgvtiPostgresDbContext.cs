using Microsoft.EntityFrameworkCore;
using SGVTI.Core.Entities.Postgres;

namespace SGVTI.Data;

/// <summary>
/// DbContext empresarial configurado exclusivamente para consumir el esquema existente 'sgvti'
/// en la base de datos PostgreSQL 'minpptrassi' (Host: 10.46.1.93).
///
/// RESTRICCIÓN DE SEGURIDAD:
/// - Mapea directamente tablas y columnas existentes sin ejecutar EnsureCreated ni Migraciones.
/// - Todas las tablas están confinadas bajo el esquema 'sgvti'.
/// </summary>
public class SgvtiPostgresDbContext : DbContext
{
    public const string SchemaName = "sgvti";

    public SgvtiPostgresDbContext(DbContextOptions<SgvtiPostgresDbContext> options)
        : base(options)
    {
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Tablas del Esquema 'sgvti'
    // ─────────────────────────────────────────────────────────────────────────
    public DbSet<Rol> Roles => Set<Rol>();
    public DbSet<Funcionario> Funcionarios => Set<Funcionario>();
    public DbSet<Sala> Salas => Set<Sala>();
    public DbSet<TipoAtencion> TiposAtencion => Set<TipoAtencion>();
    public DbSet<EstadoTurno> EstadosTurno => Set<EstadoTurno>();
    public DbSet<Visitante> Visitantes => Set<Visitante>();
    public DbSet<Visita> Visitas => Set<Visita>();
    public DbSet<Turno> Turnos => Set<Turno>();
    public DbSet<HistorialTurno> HistorialTurnos => Set<HistorialTurno>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // 1. Establecer el esquema predeterminado 'sgvti'
        modelBuilder.HasDefaultSchema(SchemaName);

        // 2. Mapeo explícito y protección de la tabla 'roles'
        modelBuilder.Entity<Rol>(entity =>
        {
            entity.ToTable("roles", SchemaName);
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Nombre).IsUnique();
        });

        // 3. Mapeo explícito de 'funcionarios' (Autenticación / Login)
        modelBuilder.Entity<Funcionario>(entity =>
        {
            entity.ToTable("funcionarios", SchemaName);
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Usuario).IsUnique();

            entity.HasOne(d => d.Rol)
                  .WithMany(p => p.Funcionarios)
                  .HasForeignKey(d => d.RolId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Sala)
                  .WithMany(p => p.Funcionarios)
                  .HasForeignKey(d => d.SalaId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // 4. Mapeo de 'salas'
        modelBuilder.Entity<Sala>(entity =>
        {
            entity.ToTable("salas", SchemaName);
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Nombre).IsUnique();
        });

        // 5. Mapeo de 'tipos_atencion'
        modelBuilder.Entity<TipoAtencion>(entity =>
        {
            entity.ToTable("tipos_atencion", SchemaName);
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Nombre).IsUnique();
        });

        // 6. Mapeo de 'estados_turno'
        modelBuilder.Entity<EstadoTurno>(entity =>
        {
            entity.ToTable("estados_turno", SchemaName);
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Codigo).IsUnique();
        });

        // 7. Mapeo de 'visitantes'
        modelBuilder.Entity<Visitante>(entity =>
        {
            entity.ToTable("visitantes", SchemaName);
            entity.HasKey(e => e.Id);
            entity.HasIndex(e => e.Documento).IsUnique();
        });

        // 8. Mapeo de 'visitas'
        modelBuilder.Entity<Visita>(entity =>
        {
            entity.ToTable("visitas", SchemaName);
            entity.HasKey(e => e.Id);

            entity.HasOne(d => d.Visitante)
                  .WithMany(p => p.Visitas)
                  .HasForeignKey(d => d.VisitanteId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.TipoAtencion)
                  .WithMany(p => p.Visitas)
                  .HasForeignKey(d => d.TipoAtencionId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Receptor)
                  .WithMany(p => p.VisitasReceptor)
                  .HasForeignKey(d => d.ReceptorId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // 9. Mapeo de 'turnos'
        modelBuilder.Entity<Turno>(entity =>
        {
            entity.ToTable("turnos", SchemaName);
            entity.HasKey(e => e.Id);

            // Índice compuesto para cálculo ágil de correlativo por día y sala
            entity.HasIndex(e => new { e.FechaTurno, e.SalaId, e.Numero });

            entity.HasOne(d => d.Visita)
                  .WithMany(p => p.Turnos)
                  .HasForeignKey(d => d.VisitaId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(d => d.Sala)
                  .WithMany(p => p.Turnos)
                  .HasForeignKey(d => d.SalaId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.EstadoTurno)
                  .WithMany(p => p.Turnos)
                  .HasForeignKey(d => d.EstadoId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Funcionario)
                  .WithMany(p => p.TurnosAtendidos)
                  .HasForeignKey(d => d.FuncionarioId)
                  .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(d => d.SalaOrigen)
                  .WithMany(p => p.TurnosOrigen)
                  .HasForeignKey(d => d.SalaOrigenId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        // 10. Mapeo de 'historial_turnos'
        modelBuilder.Entity<HistorialTurno>(entity =>
        {
            entity.ToTable("historial_turnos", SchemaName);
            entity.HasKey(e => e.Id);

            entity.HasOne(d => d.Turno)
                  .WithMany(p => p.HistorialTurnos)
                  .HasForeignKey(d => d.TurnoId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(d => d.Funcionario)
                  .WithMany(p => p.HistorialTurnos)
                  .HasForeignKey(d => d.FuncionarioId)
                  .OnDelete(DeleteBehavior.Restrict);
        });
    }
}

