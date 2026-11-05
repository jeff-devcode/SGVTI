using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Salas de Atención (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class SalasController : ControllerBase
{
    private readonly ISalaPgService _service;

    public SalasController(ISalaPgService service)
    {
        _service = service;
    }

    /// <summary>Obtiene todas las salas activas</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PgSalaResponseDto>>> GetAll([FromQuery] bool soloActivas = true)
    {
        var result = await _service.GetAllAsync(soloActivas);
        return Ok(result);
    }

    /// <summary>Obtiene una sala por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgSalaResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Crea una nueva sala</summary>
    [HttpPost]
    public async Task<ActionResult<PgSalaResponseDto>> Create([FromBody] PgSalaCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdSala }, result);
    }

    /// <summary>Actualiza una sala existente</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PgSalaResponseDto>> Update(int id, [FromBody] PgSalaUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Desactiva una sala (soft delete)</summary>
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var ok = await _service.DeleteSoftAsync(id);
        return ok ? NoContent() : NotFound();
    }
}

