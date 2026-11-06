using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Application.UseCases.Funcionarios;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class FuncionariosController : ControllerBase
{
    private readonly IFuncionarioService _service;

    public FuncionariosController(IFuncionarioService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<FuncionarioResponseDto>>> GetAll([FromQuery] bool soloActivos = true)
    {
        var result = await _service.GetAllAsync(soloActivos);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<FuncionarioResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("cedula/{nacionalidad}/{cedula:int}")]
    public async Task<ActionResult<FuncionarioResponseDto>> GetByCedula(string nacionalidad, int cedula)
    {
        var result = await _service.GetByCedulaAsync(nacionalidad.ToUpper(), cedula);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<FuncionarioResponseDto>> Create([FromBody] FuncionarioCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdFuncionario }, result);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<FuncionarioResponseDto>> Update(int id, [FromBody] FuncionarioUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

