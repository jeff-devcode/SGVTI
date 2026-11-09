namespace SGVTI.Domain.Abstractions;

/// <summary>
/// Contrato para obtener la identidad y cédula del usuario autenticado en la sesión actual.
/// </summary>
public interface ICurrentUserService
{
    /// <summary>
    /// Cédula numérica del funcionario autenticado, o 1 si no hay sesión activa.
    /// </summary>
    int Cedula { get; }

    /// <summary>
    /// Indica si la petición actual proviene de un usuario autenticado.
    /// </summary>
    bool IsAuthenticated { get; }
}

