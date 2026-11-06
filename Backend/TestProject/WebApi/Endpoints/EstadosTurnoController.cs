using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.EstadosTurno;
using SGVTI.Application.UseCases.EstadosTurno;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class EstadosTurnoController : ControllerBase
{
    private readonly IEstadoTurnoService _service;

    public EstadosTurnoController(IEstadoTurnoService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<EstadoTurnoResponseDto>>> GetAll()
    {
        var result = await _service.GetAllAsync();
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EstadoTurnoResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<EstadoTurnoResponseDto>> Create([FromBody] EstadoTurnoCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdEstadoTurno }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<EstadoTurnoResponseDto>> Update(int id, [FromBody] EstadoTurnoUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

