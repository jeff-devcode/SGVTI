namespace SGVTI.Domain.Common;

/// <summary>
/// Tipos de error de negocio. La capa de dominio no conoce HTTP; cada tipo
/// se traduce a un código de estado en la capa de presentación.
/// </summary>
public enum TipoErrorNegocio
{
    Conflicto,
    Validacion,
    NoEncontrado,
    NoAutorizado,
    ServicioNoDisponible,
    TiempoAgotado,
    RespuestaInvalida
}

/// <summary>
/// Error de regla de negocio. Debe llegar al cliente como 4xx, no como 500.
/// </summary>
public class ReglaNegocioException : Exception
{
    public TipoErrorNegocio Tipo { get; }

    public ReglaNegocioException(string mensaje, TipoErrorNegocio tipo = TipoErrorNegocio.Conflicto)
        : base(mensaje)
    {
        Tipo = tipo;
    }
}
