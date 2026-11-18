using Microsoft.EntityFrameworkCore;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;
using SGVTI.Domain.Common;

namespace SGVTI.Data.Persistence;

/// <summary>
/// Contexto de persistencia agnóstico de la aplicación.
/// Mapeo 1:1 estricto sobre el esquema existente 'sgvti'.
/// </summary>
public class ApplicationDbContext : DbContext
{
    public const string SchemaName = "sgvti";
    private readonly ICurrentUserService? _currentUserService;

    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options,
        ICurrentUserService? currentUserService = null)
        : base(options)
    {
        _currentUserService = currentUserService;
    }

    public DbSet<Rol> Roles => Set<Rol>();
    public DbSet<Funcionario> Funcionarios => Set<Funcionario>();
    public DbSet<Sala> Salas => Set<Sala>();
    public DbSet<TipoAtencion> TiposAtencion => Set<TipoAtencion>();
    public DbSet<EstadoTurno> EstadosTurno => Set<EstadoTurno>();
    public DbSet<Visitante> Visitantes => Set<Visitante>();
    public DbSet<Visita> Visitas => Set<Visita>();
    public DbSet<Turno> Turnos => Set<Turno>();
    public DbSet<HistorialTurno> HistorialTurnos => Set<HistorialTurno>();
    public DbSet<PreguntaSeguridad> PreguntasSeguridad => Set<PreguntaSeguridad>();
    public DbSet<FuncionarioPreguntaSeguridad> FuncionarioPreguntasSeguridad => Set<FuncionarioPreguntaSeguridad>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // 1. Esquema por defecto
        modelBuilder.HasDefaultSchema(SchemaName);

        // 2. roles
        modelBuilder.Entity<Rol>(entity =>
        {
            entity.ToTable("roles", SchemaName);
            entity.HasKey(e => e.IdRol);
        });

        // 3. salas
        modelBuilder.Entity<Sala>(entity =>
        {
            entity.ToTable("salas", SchemaName);
            entity.HasKey(e => e.IdSala);
        });

        // 4. tipos_atencion
        modelBuilder.Entity<TipoAtencion>(entity =>
        {
            entity.ToTable("tipos_atencion", SchemaName);
            entity.HasKey(e => e.IdTipoAtencion);

            entity.HasOne(d => d.Sala)
                  .WithMany(p => p.TiposAtencion)
                  .HasForeignKey(d => d.SalaId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // 5. estados_turno
        modelBuilder.Entity<EstadoTurno>(entity =>
        {
            entity.ToTable("estados_turno", SchemaName);
            entity.HasKey(e => e.IdEstadoTurno);
        });

        // 6. funcionarios
        modelBuilder.Entity<Funcionario>(entity =>
        {
            entity.ToTable("funcionarios", SchemaName);
            entity.HasKey(e => e.IdFuncionario);

            entity.HasOne(d => d.Rol)
                  .WithMany(p => p.Funcionarios)
                  .HasForeignKey(d => d.RolId)
                  .HasConstraintName("funcionarios_roles")
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Sala)
                  .WithMany(p => p.Funcionarios)
                  .HasForeignKey(d => d.SalaId)
                  .HasConstraintName("funcionarios_salas")
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // 7. visitantes
        modelBuilder.Entity<Visitante>(entity =>
        {
            entity.ToTable("visitantes", SchemaName);
            entity.HasKey(e => e.IdVisitante);
        });

        // 8. visitas
        modelBuilder.Entity<Visita>(entity =>
        {
            entity.ToTable("visitas", SchemaName);
            entity.HasKey(e => e.IdVisita);

            entity.HasOne(d => d.Visitante)
                  .WithMany(p => p.Visitas)
                  .HasForeignKey(d => d.VisitanteId)
                  .HasConstraintName("visitas_visitantes")
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.TipoAtencion)
                  .WithMany(p => p.Visitas)
                  .HasForeignKey(d => d.TipoAtencionId)
                  .HasConstraintName("visitas_tipos_atencion")
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Receptor)
                  .WithMany(p => p.VisitasReceptor)
                  .HasForeignKey(d => d.ReceptorId)
                  .HasConstraintName("visitas_funcionarios")
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // 9. turnos
        modelBuilder.Entity<Turno>(entity =>
        {
            entity.ToTable("turnos", SchemaName);
            entity.HasKey(e => e.IdTurno);

            entity.HasOne(d => d.Visita)
                  .WithMany(p => p.Turnos)
                  .HasForeignKey(d => d.VisitaId)
                  .HasConstraintName("turnos_visitas")
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Sala)
                  .WithMany(p => p.Turnos)
                  .HasForeignKey(d => d.SalaId)
                  .HasConstraintName("turnos_salas")
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Funcionario)
                  .WithMany(p => p.Turnos)
                  .HasForeignKey(d => d.FuncionarioId)
                  .HasConstraintName("turnos_funcionarios")
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // 10. historial_turnos
        modelBuilder.Entity<HistorialTurno>(entity =>
        {
            entity.ToTable("historial_turnos", SchemaName);
            entity.HasKey(e => e.IdHistorialTurno);

            entity.HasOne(d => d.Turno)
                  .WithMany(p => p.HistorialTurnos)
                  .HasForeignKey(d => d.TurnoId)
                  .HasConstraintName("historial_turnos_turnos")
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(d => d.Funcionario)
                  .WithMany(p => p.HistorialTurnos)
                  .HasForeignKey(d => d.FuncionarioId)
                  .HasConstraintName("historial_turnos_funcionarios")
                  .OnDelete(DeleteBehavior.Restrict);
        });

        // 11. preguntas_seg
        modelBuilder.Entity<PreguntaSeguridad>(entity =>
        {
            entity.ToTable("preguntas_seg", SchemaName);
            entity.HasKey(e => e.IdPreguntaSeg);
            entity.Property(e => e.IdPreguntaSeg).HasColumnName("id_preguntaseg");
            entity.Property(e => e.Sdescripcion).HasColumnName("sdescripcion").IsRequired();
            entity.Property(e => e.Benabled).HasColumnName("benabled").HasDefaultValue(true);
            entity.Property(e => e.NusuarioCreacion).HasColumnName("nusuario_creacion");
            entity.Property(e => e.DfechaCreacion).HasColumnName("dfecha_creacion");
            entity.Property(e => e.NusuarioActualizacion).HasColumnName("nusuario_actualizacion");
            entity.Property(e => e.DfechaActualizacion).HasColumnName("dfecha_actualizacion");
        });

        // 12. funcionario_pseguridad
        modelBuilder.Entity<FuncionarioPreguntaSeguridad>(entity =>
        {
            entity.ToTable("funcionario_pseguridad", SchemaName);
            entity.HasKey(e => e.IdFpseguridad);
            entity.Property(e => e.IdFpseguridad).HasColumnName("id_fpseguridad");
            entity.Property(e => e.IdFuncionario).HasColumnName("id_funcionario");
            entity.Property(e => e.IdPreguntaSeg).HasColumnName("id_preguntaseg");
            entity.Property(e => e.DfechaReg).HasColumnName("dfecha_reg");
            entity.Property(e => e.Srespuesta).HasColumnName("srespuesta").IsRequired();
            entity.Property(e => e.NusuarioCreacion).HasColumnName("nusuario_creacion");
            entity.Property(e => e.DfechaCreacion).HasColumnName("dfecha_creacion");
            entity.Property(e => e.NusuarioActualizacion).HasColumnName("nusuario_actualizacion");
            entity.Property(e => e.DfechaActualizacion).HasColumnName("dfecha_actualizacion");

            // Índice único uq_funcionario_pregunta (id_funcionario, id_preguntaseg)
            entity.HasIndex(e => new { e.IdFuncionario, e.IdPreguntaSeg })
                  .IsUnique()
                  .HasDatabaseName("uq_funcionario_pregunta");

            entity.HasOne(d => d.Funcionario)
                  .WithMany(p => p.PreguntasSeguridad)
                  .HasForeignKey(d => d.IdFuncionario)
                  .HasConstraintName("funcionario_pseguridad_funcionario_fkey")
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(d => d.PreguntaSeguridad)
                  .WithMany(p => p.FuncionarioPreguntas)
                  .HasForeignKey(d => d.IdPreguntaSeg)
                  .HasConstraintName("funcionario_pseguridad_preguntas_seg_fkey")
                  .OnDelete(DeleteBehavior.Restrict);
        });
    }

    public override int SaveChanges()
    {
        ApplyAuditInformation();
        ConvertirMarcasUtcAHoraCaracas();   // nuevo
        return base.SaveChanges();
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        ApplyAuditInformation();
        ConvertirMarcasUtcAHoraCaracas();   // nuevo
        return base.SaveChangesAsync(cancellationToken);
    }

    private void ApplyAuditInformation()
    {
        var usuarioAuditoria = _currentUserService?.Cedula ?? 1;

        foreach (var entry in ChangeTracker.Entries<IAuditableEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                if (entry.Entity.DfechaCreacion == default)
                {
                    entry.Entity.DfechaCreacion = DateTime.UtcNow;
                }

                if (entry.Entity.NusuarioCreacion <= 0 || entry.Entity.NusuarioCreacion == 1)
                {
                    entry.Entity.NusuarioCreacion = usuarioAuditoria;
                }
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.DfechaActualizacion = DateTime.UtcNow;
                entry.Entity.NusuarioActualizacion = usuarioAuditoria;

                // Blindaje: Evitar que una actualización sobreescriba los valores originales de creación
                entry.Property(x => x.NusuarioCreacion).IsModified = false;
                entry.Property(x => x.DfechaCreacion).IsModified = false;
            }
        }
    }

    /// <summary>
    /// Traduce a hora local de Caracas solo las marcas que el dominio generó en UTC.
    /// No toca filas históricas ni valores ya locales (Kind = Unspecified).
    /// </summary>
    private void ConvertirMarcasUtcAHoraCaracas()
    {
        foreach (var entry in ChangeTracker.Entries())
        {
            if(entry.State is not (EntityState.Added or EntityState.Modified))
                continue;

            foreach (var property in entry.Properties)
            {
                var tipo = property.Metadata.ClrType;
                if(tipo != typeof(DateTime) && tipo != typeof(DateTime?))
                    continue;

                if(property.CurrentValue is not DateTime valor)
                    continue;

                if(valor.Kind != DateTimeKind.Utc)
                    continue;

                property.CurrentValue = CaracasTime.ACaracas(valor);
            }
        }
    }
}

