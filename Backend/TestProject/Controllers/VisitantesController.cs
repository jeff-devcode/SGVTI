using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Common;
using SGVTI.DTOs.Visitantes;
using SGVTI.Services.Interfaces;

namespace SGVTI.Controllers;

/// <summary>
/// Controlador para el registro, consulta y actualización de los ciudadanos o visitantes.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class VisitantesController : ControllerBase
{
    private readonly IVisitanteService _visitanteService;

    public VisitantesController(IVisitanteService visitanteService)
    {
        _visitanteService = visitanteService ?? throw new ArgumentNullException(nameof(visitanteService));
    }

    /// <summary>
    /// Consulta o busca visitantes por documento, nombres o apellidos.
    /// </summary>
    /// <param name="busqueda">Término de búsqueda opcional.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Lista de visitantes coincidentes.</returns>
    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<VisitanteResponseDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] string? busqueda, CancellationToken cancellationToken)
    {
        var result = await _visitanteService.SearchAsync(busqueda, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Obtiene un visitante por su identificador primario.
    /// </summary>
    /// <param name="id">Identificador único del visitante.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Detalles del visitante.</returns>
    [HttpGet("{id:long}")]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(long id, CancellationToken cancellationToken)
    {
        var result = await _visitanteService.GetByIdAsync(id, cancellationToken);
        if (!result.Success)
        {
            return NotFound(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Obtiene los datos de un visitante mediante su documento de identidad (ej. V-12345678).
    /// </summary>
    /// <param name="documento">Cédula o número de documento.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Detalle del visitante.</returns>
    [HttpGet("documento/{documento}")]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByDocumento(string documento, CancellationToken cancellationToken)
    {
        var result = await _visitanteService.GetByDocumentoAsync(documento, cancellationToken);
        if (!result.Success)
        {
            return NotFound(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Registra un nuevo visitante en el sistema.
    /// </summary>
    /// <param name="dto">Datos del nuevo visitante.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Visitante creado con su ID asignado.</returns>
    [HttpPost]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Create([FromBody] VisitanteCreateDto dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<VisitanteResponseDto>.Fail("Datos del visitante inválidos."));
        }

        var result = await _visitanteService.CreateAsync(dto, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return CreatedAtAction(nameof(GetById), new { id = result.Data!.Id }, result);
    }

    /// <summary>
    /// Actualiza los datos personales de un visitante existente.
    /// </summary>
    /// <param name="id">ID del visitante a modificar.</param>
    /// <param name="dto">Campos actualizados.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Visitante actualizado.</returns>
    [HttpPut("{id:long}")]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<VisitanteResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Update(long id, [FromBody] VisitanteUpdateDto dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<VisitanteResponseDto>.Fail("Datos suministrados inválidos."));
        }

        var result = await _visitanteService.UpdateAsync(id, dto, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Elimina un visitante si no posee turnos asociados.
    /// </summary>
    /// <param name="id">Identificador del visitante.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Resultado de la eliminación.</returns>
    [HttpDelete("{id:long}")]
    [ProducesResponseType(typeof(ApiResponse<bool>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<bool>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Delete(long id, CancellationToken cancellationToken)
    {
        var result = await _visitanteService.DeleteAsync(id, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }
}

