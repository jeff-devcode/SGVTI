using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Estados de Turno (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class EstadosTurnoController : ControllerBase
{
    private readonly IEstadoTurnoPgService _service;

    public EstadosTurnoController(IEstadoTurnoPgService service)
    {
        _service = service;
    }

    /// <summary>Obtiene todos los estados de turno</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PgEstadoTurnoResponseDto>>> GetAll()
    {
        var result = await _service.GetAllAsync();
        return Ok(result);
    }

    /// <summary>Obtiene un estado de turno por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgEstadoTurnoResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Crea un nuevo estado de turno</summary>
    [HttpPost]
    public async Task<ActionResult<PgEstadoTurnoResponseDto>> Create([FromBody] PgEstadoTurnoCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdEstadoTurno }, result);
    }

    /// <summary>Actualiza un estado de turno existente</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PgEstadoTurnoResponseDto>> Update(int id, [FromBody] PgEstadoTurnoUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

