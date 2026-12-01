using System.Net;
using System.Text.Json;
using SGVTI.Application.DTOs.Common;
using SGVTI.Domain.Common;

namespace SGVTI.WebApi.Middleware;

public class GlobalExceptionHandlerMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionHandlerMiddleware> _logger;

    public GlobalExceptionHandlerMiddleware(RequestDelegate next, ILogger<GlobalExceptionHandlerMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (ReglaNegocioException ex)
        {
            _logger.LogWarning("Regla de negocio: {Message}", ex.Message);
            await HandleExceptionAsync(context, ex, ObtenerStatusCode(ex.Tipo));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error no controlado: {Message}", ex.Message);
            await HandleExceptionAsync(context, ex, (int)HttpStatusCode.InternalServerError);
        }
    }

    private static int ObtenerStatusCode(TipoErrorNegocio tipo) => tipo switch
    {
        TipoErrorNegocio.Validacion => (int)HttpStatusCode.BadRequest,
        TipoErrorNegocio.NoEncontrado => (int)HttpStatusCode.NotFound,
        TipoErrorNegocio.NoAutorizado => (int)HttpStatusCode.Forbidden,
        TipoErrorNegocio.ServicioNoDisponible => (int)HttpStatusCode.ServiceUnavailable,
        TipoErrorNegocio.TiempoAgotado => (int)HttpStatusCode.GatewayTimeout,
        TipoErrorNegocio.RespuestaInvalida => (int)HttpStatusCode.BadGateway,
        _ => (int)HttpStatusCode.Conflict
    };

    private static Task HandleExceptionAsync(HttpContext context, Exception exception, int statusCode)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = statusCode;

        // Los errores de negocio controlados muestran su mensaje;
        // los errores no controlados con status >= 500 se ocultan.
        var mensaje = exception is ReglaNegocioException
            ? exception.Message
            : (statusCode >= 500
                ? "Ocurrió un error interno en el servidor."
                : exception.Message);

        var response = ApiResponse<object>.Fail(
            mensaje,
            new List<string> { exception.Message }
        );

        var json = JsonSerializer.Serialize(response, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        });

        return context.Response.WriteAsync(json);
    }
}
