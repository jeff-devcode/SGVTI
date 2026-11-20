namespace SGVTI.Domain.Common;

/// <summary>
/// Error de regla de negocio. Debe llegar al cliente como 4xx, no como 500.
/// </summary>
public class ReglaNegocioException : Exception
{
    public int StatusCode { get; }

    public ReglaNegocioException(string mensaje, int statusCode = 409)
        : base(mensaje)
    {
        StatusCode = statusCode;
    }
}
