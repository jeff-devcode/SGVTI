using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de IEstadoTurnoRepository usando EF Core
/// </summary>
public class EstadoTurnoRepository : Repository<EstadoTurno, int>, IEstadoTurnoRepository
{
    public EstadoTurnoRepository(ApplicationDbContext context) : base(context)
    {
    }
}

