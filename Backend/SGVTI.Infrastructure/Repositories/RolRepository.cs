using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de IRolRepository usando EF Core
/// </summary>
public class RolRepository : Repository<Rol, int>, IRolRepository
{
    public RolRepository(ApplicationDbContext context) : base(context)
    {
    }
}

