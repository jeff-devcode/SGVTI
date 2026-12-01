using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Roles
/// </summary>
public interface IRolRepository : IRepository<Rol, int>
{
}

