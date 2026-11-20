using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.Common;
using SGVTI.Application.DTOs.Saime;
using SGVTI.Application.UseCases.Saime;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class SaimeController : ControllerBase
{
    private readonly ISaimeService _service;

    public SaimeController(ISaimeService service)
    {
        _service = service;
    }

    /// <summary>
    /// Consulta una persona en SAIME a través del backend (el token nunca llega al frontend).
    /// </summary>
    [HttpGet("buscar")]
    public async Task<ActionResult<SaimePersonaDto>> Buscar(
        [FromQuery] string? letra,
        [FromQuery] int numcedula,
        CancellationToken cancellationToken)
    {
        var letraNormalizada = (letra ?? string.Empty).Trim().ToUpperInvariant();

        if (letraNormalizada is not ("V" or "E"))
            return BadRequest(ApiResponse<object>.Fail("La letra debe ser V o E."));

        if (numcedula <= 0 || numcedula > 99_999_999)
            return BadRequest(ApiResponse<object>.Fail("El número de cédula no es válido."));

        var persona = await _service.BuscarAsync(letraNormalizada, numcedula, cancellationToken);

        return persona is null
            ? NotFound(ApiResponse<object>.Fail(
                $"No se encontró la cédula {letraNormalizada}-{numcedula} en SAIME."))
            : Ok(persona);
    }
}
