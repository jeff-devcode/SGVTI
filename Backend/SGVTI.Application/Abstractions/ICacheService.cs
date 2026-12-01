namespace SGVTI.Application.Abstractions;

/// <summary>
/// Puerto de caché usado por los casos de uso. La implementación concreta
/// (memoria, distribuida, etc.) vive en la capa de infraestructura.
/// </summary>
public interface ICacheService
{
    bool TryGetValue<T>(string key, out T? value);
    void Set<T>(string key, T value, TimeSpan? expiration = null);
    void Remove(string key);
}
