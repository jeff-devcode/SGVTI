using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Visitantes (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class VisitantesController : ControllerBase
{
    private readonly IVisitantePgService _service;

    public VisitantesController(IVisitantePgService service)
    {
        _service = service;
    }

    /// <summary>Obtiene todos los visitantes. Acepta parámetro de búsqueda ?busqueda=texto</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PgVisitanteResponseDto>>> GetAll([FromQuery] string? busqueda = null)
    {
        var result = await _service.GetAllAsync(busqueda);
        return Ok(result);
    }

    /// <summary>Obtiene un visitante por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgVisitanteResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Busca un visitante por cédula — ej: /Visitantes/cedula/V/12345678</summary>
    [HttpGet("cedula/{nacionalidad}/{cedula:int}")]
    public async Task<ActionResult<PgVisitanteResponseDto>> GetByCedula(string nacionalidad, int cedula)
    {
        var result = await _service.GetByCedulaAsync(nacionalidad.ToUpper(), cedula);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Crea un nuevo visitante</summary>
    [HttpPost]
    public async Task<ActionResult<PgVisitanteResponseDto>> Create([FromBody] PgVisitanteCreateDto dto)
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

    /// <summary>Actualiza un visitante existente</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PgVisitanteResponseDto>> Update(int id, [FromBody] PgVisitanteUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}
