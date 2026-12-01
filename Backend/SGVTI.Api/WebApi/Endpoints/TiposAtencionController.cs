using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.TiposAtencion;
using SGVTI.Application.UseCases.TiposAtencion;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class TiposAtencionController : ControllerBase
{
    private readonly ITipoAtencionService _service;

    public TiposAtencionController(ITipoAtencionService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TipoAtencionResponseDto>>> GetAll([FromQuery] bool soloActivos = true)
    {
        var result = await _service.GetAllAsync(soloActivos);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TipoAtencionResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<TipoAtencionResponseDto>> Create([FromBody] TipoAtencionCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdTipoAtencion }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<TipoAtencionResponseDto>> Update(int id, [FromBody] TipoAtencionUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

