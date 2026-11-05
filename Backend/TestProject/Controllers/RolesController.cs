using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Roles de Funcionarios (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class RolesController : ControllerBase
{
    private readonly IRolPgService _service;

    public RolesController(IRolPgService service)
    {
        _service = service;
    }

    /// <summary>Obtiene todos los roles</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PgRolResponseDto>>> GetAll()
    {
        var result = await _service.GetAllAsync();
        return Ok(result);
    }

    /// <summary>Obtiene un rol por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgRolResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Crea un nuevo rol</summary>
    [HttpPost]
    public async Task<ActionResult<PgRolResponseDto>> Create([FromBody] PgRolCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdRol }, result);
    }

    /// <summary>Actualiza un rol existente</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PgRolResponseDto>> Update(int id, [FromBody] PgRolUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

