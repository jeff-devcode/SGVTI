using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.Roles;
using SGVTI.Application.UseCases.Roles;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class RolesController : ControllerBase
{
    private readonly IRolService _service;

    public RolesController(IRolService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<RolResponseDto>>> GetAll()
    {
        var result = await _service.GetAllAsync();
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RolResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<RolResponseDto>> Create([FromBody] RolCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdRol }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<RolResponseDto>> Update(int id, [FromBody] RolUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

