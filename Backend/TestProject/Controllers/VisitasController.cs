using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Visitas (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class VisitasController : ControllerBase
{
    private readonly IVisitaPgService _service;

    public VisitasController(IVisitaPgService service)
    {
        _service = service;
    }

    /// <summary>Obtiene una visita por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgVisitaResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Obtiene las visitas de un visitante</summary>
    [HttpGet("visitante/{visitanteId:int}")]
    public async Task<ActionResult<IEnumerable<PgVisitaResponseDto>>> GetByVisitante(int visitanteId)
    {
        var result = await _service.GetByVisitanteAsync(visitanteId);
        return Ok(result);
    }

    /// <summary>Registra una nueva visita</summary>
    [HttpPost]
    public async Task<ActionResult<PgVisitaResponseDto>> Create([FromBody] PgVisitaCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdVisita }, result);
    }
}

