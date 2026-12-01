namespace SGVTI.Application.Abstractions;

/// <summary>
/// Puerto para obtener la hora actual. Permite sustituir el reloj del sistema
/// en pruebas y evita depender de <see cref="DateTime.UtcNow"/> de forma directa.
/// </summary>
public interface IClock
{
    DateTime UtcNow { get; }
}
