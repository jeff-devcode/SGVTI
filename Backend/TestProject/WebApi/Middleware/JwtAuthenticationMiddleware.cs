using SGVTI.Application.UseCases.Auth;

namespace SGVTI.WebApi.Middleware;

public class JwtAuthenticationMiddleware
{
    private readonly RequestDelegate _next;

    public JwtAuthenticationMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context, ITokenService tokenService)
    {
        var authHeader = context.Request.Headers["Authorization"].FirstOrDefault();

        string? token = null;

        if(!string.IsNullOrEmpty(authHeader) &&
            authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            token = authHeader["Bearer ".Length..].Trim();
        }

        // El navegador no permite enviar el header Authorization en el handshake WebSocket.
        // SignalR usa accessTokenFactory y envía el JWT en ?access_token=...
        if(string.IsNullOrWhiteSpace(token) &&
            context.Request.Path.StartsWithSegments("/hubs"))
        {
            token = context.Request.Query["access_token"].FirstOrDefault();
        }

        if(!string.IsNullOrWhiteSpace(token))
        {
            var principal = tokenService.ValidateToken(token);

            if(principal != null)
            {
                context.User = principal;
            }
        }
        
        await _next(context);
    }
}

