using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.Salas;
using SGVTI.Application.UseCases.Salas;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class SalasController : ControllerBase
{
    private readonly ISalaService _service;

    public SalasController(ISalaService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<SalaResponseDto>>> GetAll([FromQuery] bool soloActivas = true)
    {
        var result = await _service.GetAllAsync(soloActivas);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<SalaResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<SalaResponseDto>> Create([FromBody] SalaCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdSala }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<SalaResponseDto>> Update(int id, [FromBody] SalaUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var ok = await _service.DeleteSoftAsync(id);
        return ok ? NoContent() : NotFound();
    }
}

