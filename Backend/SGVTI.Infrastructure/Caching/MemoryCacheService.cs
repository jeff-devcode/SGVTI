using Microsoft.Extensions.Caching.Memory;
using SGVTI.Application.Abstractions;

namespace SGVTI.Infrastructure.Caching;

/// <summary>
/// Adaptador de <see cref="ICacheService"/> sobre IMemoryCache.
/// </summary>
public sealed class MemoryCacheService : ICacheService
{
    private readonly IMemoryCache _cache;

    public MemoryCacheService(IMemoryCache cache)
    {
        _cache = cache;
    }

    public bool TryGetValue<T>(string key, out T? value) => _cache.TryGetValue(key, out value);

    public void Set<T>(string key, T value, TimeSpan? expiration = null)
    {
        if (expiration.HasValue)
        {
            _cache.Set(key, value, expiration.Value);
            return;
        }

        _cache.Set(key, value);
    }

    public void Remove(string key) => _cache.Remove(key);
}
