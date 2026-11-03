using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SGVTI.Core.Entities;

namespace SGVTI.Data.Configurations;

public class VisitanteConfiguration : IEntityTypeConfiguration<Visitante>
{
    public void Configure(EntityTypeBuilder<Visitante> builder)
    {
        builder.ToTable("Visitantes");

        builder.HasKey(v => v.Id);

        builder.Property(v => v.Documento)
            .IsRequired()
            .HasMaxLength(30);

        builder.HasIndex(v => v.Documento)
            .IsUnique();

        builder.Property(v => v.Nombres)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(v => v.Apellidos)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(v => v.Telefono)
            .HasMaxLength(30);

        builder.Property(v => v.CorreoElectronico)
            .HasMaxLength(120);

        builder.Property(v => v.FechaCreacion)
            .IsRequired();

        builder.HasMany(v => v.Turnos)
            .WithOne(t => t.Visitante)
            .HasForeignKey(t => t.VisitanteId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

