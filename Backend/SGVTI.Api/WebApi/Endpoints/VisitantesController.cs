using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.Visitantes;
using SGVTI.Application.UseCases.Visitantes;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class VisitantesController : ControllerBase
{
    private readonly IVisitanteService _service;

    public VisitantesController(IVisitanteService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<VisitanteResponseDto>>> GetAll([FromQuery] string? busqueda = null)
    {
        var result = await _service.GetAllAsync(busqueda);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<VisitanteResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("cedula/{nacionalidad}/{cedula:int}")]
    public async Task<ActionResult<VisitanteResponseDto>> GetByCedula(string nacionalidad, int cedula)
    {
        var result = await _service.GetByCedulaAsync(nacionalidad.ToUpper(), cedula);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<VisitanteResponseDto>> Create([FromBody] VisitanteCreateDto dto)
    {
        try
        {
            var result = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = result.IdVisitante }, result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { mensaje = ex.Message });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<VisitanteResponseDto>> Update(int id, [FromBody] VisitanteUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

