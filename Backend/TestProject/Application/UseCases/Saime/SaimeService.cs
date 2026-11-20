using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using SGVTI.Application.Config;
using SGVTI.Application.DTOs.Saime;
using SGVTI.Domain.Common;

namespace SGVTI.Application.UseCases.Saime;

public interface ISaimeService
{
    /// <summary>
    /// Consulta una cédula en la API externa SAIME.
    /// Devuelve null cuando SAIME no tiene el registro (404).
    /// </summary>
    Task<SaimePersonaDto?> BuscarAsync(string letra, int numcedula, CancellationToken cancellationToken = default);
}

public class SaimeService : ISaimeService
{
    public const string ClientName = "Saime";

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IMemoryCache _cache;
    private readonly SaimeSettings _settings;
    private readonly ILogger<SaimeService> _logger;

    public SaimeService(
        IHttpClientFactory httpClientFactory,
        IMemoryCache cache,
        IOptions<SaimeSettings> settings,
        ILogger<SaimeService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _cache = cache;
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<SaimePersonaDto?> BuscarAsync(string letra, int numcedula, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(_settings.Token))
        {
            _logger.LogError("SaimeSettings:Token no está configurado.");
            throw new ReglaNegocioException("El servicio de consulta SAIME no está configurado.", 503);
        }

        var cacheKey = $"saime:{letra}:{numcedula}";

        // Se cachea también el "no encontrado" para no repetir consultas inútiles.
        if (_cache.TryGetValue(cacheKey, out CacheEntry? entry) && entry is not null)
            return entry.Persona;

        var persona = await ConsultarApiAsync(letra, numcedula, cancellationToken);

        if (_settings.CacheMinutes > 0)
        {
            _cache.Set(
                cacheKey,
                new CacheEntry(persona),
                TimeSpan.FromMinutes(_settings.CacheMinutes));
        }

        return persona;
    }

    private async Task<SaimePersonaDto?> ConsultarApiAsync(string letra, int numcedula, CancellationToken cancellationToken)
    {
        var client = _httpClientFactory.CreateClient(ClientName);

        using var request = new HttpRequestMessage(
            HttpMethod.Get,
            $"api/v1/saime/buscar?letra={Uri.EscapeDataString(letra)}&numcedula={numcedula}");

        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.Token);

        HttpResponseMessage response;
        try
        {
            response = await client.SendAsync(request, cancellationToken);
        }
        catch (TaskCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning("SAIME no respondió dentro del tiempo de espera configurado.");
            throw new ReglaNegocioException("El servicio SAIME no respondió a tiempo.", 504);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogWarning(ex, "No fue posible conectar con SAIME en {BaseUrl}.", _settings.BaseUrl);
            throw new ReglaNegocioException("No se pudo conectar con el servicio SAIME.", 502);
        }

        using (response)
        {
            if (response.StatusCode == HttpStatusCode.NotFound)
                return null;

            if (!response.IsSuccessStatusCode)
            {
                var cuerpo = await response.Content.ReadAsStringAsync(cancellationToken);

                // Nunca se registra el header Authorization, solo el cuerpo de error.
                _logger.LogWarning(
                    "SAIME respondió {StatusCode}: {Cuerpo}",
                    (int)response.StatusCode,
                    cuerpo);

                throw new ReglaNegocioException(
                    "No fue posible consultar SAIME en este momento.", 502);
            }

            var data = await response.Content.ReadFromJsonAsync<SaimeApiResponse>(
                cancellationToken: cancellationToken);

            return data is null ? null : Map(data);
        }
    }

    private static SaimePersonaDto Map(SaimeApiResponse data)
    {
        var partes = new[]
        {
            data.PrimerNombre,
            data.SegundoNombre,
            data.PrimerApellido,
            data.SegundoApellido
        }
        .Where(p => !string.IsNullOrWhiteSpace(p))
        .Select(p => p!.Trim());

        return new SaimePersonaDto
        {
            Numcedula = data.Numcedula,
            Letra = data.Letra,
            PrimerNombre = data.PrimerNombre,
            SegundoNombre = data.SegundoNombre,
            PrimerApellido = data.PrimerApellido,
            SegundoApellido = data.SegundoApellido,
            Sexo = data.Sexo,
            FechaNacimiento = data.FechaNacimiento,
            CodObjecion = data.CodObjecion,
            NombreCompleto = string.Join(' ', partes)
        };
    }

    private sealed record CacheEntry(SaimePersonaDto? Persona);
}
