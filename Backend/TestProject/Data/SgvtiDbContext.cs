using System.Reflection;
using Microsoft.EntityFrameworkCore;
using SGVTI.Core.Entities;

namespace SGVTI.Data;

/// <summary>
/// Contexto de Entity Framework Core para el SGVTI.
/// </summary>
public class SgvtiDbContext : DbContext
{
    public SgvtiDbContext(DbContextOptions<SgvtiDbContext> options) : base(options)
    {
    }

    public DbSet<Visitante> Visitantes => Set<Visitante>();
    public DbSet<TurnoAtencion> TurnosAtencion => Set<TurnoAtencion>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Aplica todas las configuraciones IEntityTypeConfiguration del ensamblado actual
        modelBuilder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var entries = ChangeTracker.Entries<BaseEntity>();

        foreach (var entry in entries)
        {
            if (entry.State == EntityState.Modified)
            {
                entry.Entity.FechaModificacion = DateTime.UtcNow;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}

