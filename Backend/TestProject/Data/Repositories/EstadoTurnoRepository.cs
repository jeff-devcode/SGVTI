using SGVTI.Data.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Data.Repositories;

/// <summary>
/// Implementación de IEstadoTurnoRepository usando EF Core
/// </summary>
public class EstadoTurnoRepository : Repository<EstadoTurno, int>, IEstadoTurnoRepository
{
    public EstadoTurnoRepository(ApplicationDbContext context) : base(context)
    {
    }
}

