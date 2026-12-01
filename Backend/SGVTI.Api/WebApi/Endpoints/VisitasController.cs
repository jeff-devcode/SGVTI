using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.Visitas;
using SGVTI.Application.UseCases.Visitas;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class VisitasController : ControllerBase
{
    private readonly IVisitaService _service;

    public VisitasController(IVisitaService service)
    {
        _service = service;
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<VisitaResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("visitante/{visitanteId:int}")]
    public async Task<ActionResult<IEnumerable<VisitaResponseDto>>> GetByVisitante(int visitanteId)
    {
        var result = await _service.GetByVisitanteAsync(visitanteId);
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<VisitaResponseDto>> Create([FromBody] VisitaCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdVisita }, result);
    }
}

