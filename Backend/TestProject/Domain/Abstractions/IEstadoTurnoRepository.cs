using SGVTI.Domain.Entities;

namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato de repositorio para el dominio de Estados de Turno
/// </summary>
public interface IEstadoTurnoRepository : IRepository<EstadoTurno, int>
{
}

