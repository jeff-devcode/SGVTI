using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Tipos de Atención (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class TiposAtencionController : ControllerBase
{
    private readonly ITipoAtencionPgService _service;

    public TiposAtencionController(ITipoAtencionPgService service)
    {
        _service = service;
    }

    /// <summary>Obtiene todos los tipos de atención activos</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PgTipoAtencionResponseDto>>> GetAll([FromQuery] bool soloActivos = true)
    {
        var result = await _service.GetAllAsync(soloActivos);
        return Ok(result);
    }

    /// <summary>Obtiene un tipo de atención por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgTipoAtencionResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Crea un nuevo tipo de atención</summary>
    [HttpPost]
    public async Task<ActionResult<PgTipoAtencionResponseDto>> Create([FromBody] PgTipoAtencionCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdTipoAtencion }, result);
    }

    /// <summary>Actualiza un tipo de atención existente</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PgTipoAtencionResponseDto>> Update(int id, [FromBody] PgTipoAtencionUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

