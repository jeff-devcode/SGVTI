using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SGVTI.Core.Entities;

namespace SGVTI.Data.Configurations;

public class TurnoAtencionConfiguration : IEntityTypeConfiguration<TurnoAtencion>
{
    public void Configure(EntityTypeBuilder<TurnoAtencion> builder)
    {
        builder.ToTable("TurnosAtencion");

        builder.HasKey(t => t.Id);

        builder.Property(t => t.Numero)
            .IsRequired();

        builder.Property(t => t.Codigo)
            .IsRequired()
            .HasMaxLength(20);

        builder.Property(t => t.FechaTurno)
            .IsRequired();

        builder.Property(t => t.Estado)
            .IsRequired()
            .HasConversion<string>()
            .HasMaxLength(30);

        builder.Property(t => t.Prioridad)
            .IsRequired()
            .HasDefaultValue(false);

        builder.Property(t => t.MotivoVisita)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(t => t.Sala)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(t => t.Funcionario)
            .HasMaxLength(150);

        builder.Property(t => t.Observaciones)
            .HasMaxLength(500);

        builder.Property(t => t.FechaCreacion)
            .IsRequired();

        // Índices para optimizar consultas de cola de espera, reportes y numeración diaria
        builder.HasIndex(t => new { t.FechaTurno, t.Sala, t.Numero });
        builder.HasIndex(t => t.Estado);
        builder.HasIndex(t => t.FechaTurno);
    }
}

