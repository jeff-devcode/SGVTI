using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Funcionarios (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class FuncionariosController : ControllerBase
{
    private readonly IFuncionarioPgService _service;

    public FuncionariosController(IFuncionarioPgService service)
    {
        _service = service;
    }

    /// <summary>Obtiene todos los funcionarios activos</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PgFuncionarioResponseDto>>> GetAll([FromQuery] bool soloActivos = true)
    {
        var result = await _service.GetAllAsync(soloActivos);
        return Ok(result);
    }

    /// <summary>Obtiene un funcionario por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgFuncionarioResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Busca un funcionario por cédula — ej: /Funcionarios/cedula/V/12345678</summary>
    [HttpGet("cedula/{nacionalidad}/{cedula:int}")]
    public async Task<ActionResult<PgFuncionarioResponseDto>> GetByCedula(string nacionalidad, int cedula)
    {
        var result = await _service.GetByCedulaAsync(nacionalidad.ToUpper(), cedula);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Crea un nuevo funcionario</summary>
    [HttpPost]
    public async Task<ActionResult<PgFuncionarioResponseDto>> Create([FromBody] PgFuncionarioCreateDto dto)
    {
        var result = await _service.CreateAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdFuncionario }, result);
    }

    /// <summary>Actualiza un funcionario existente</summary>
    [HttpPut("{id:int}")]
    public async Task<ActionResult<PgFuncionarioResponseDto>> Update(int id, [FromBody] PgFuncionarioUpdateDto dto)
    {
        var result = await _service.UpdateAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Autenticación/Login de funcionario</summary>
    [HttpPost("login")]
    public async Task<ActionResult<PgFuncionarioResponseDto>> Login([FromBody] PgLoginDto dto)
    {
        var funcionario = await _service.LoginAsync(dto);
        if (funcionario == null)
        {
            return Unauthorized(new { mensaje = "Cédula o contraseña inválida." });
        }
        return Ok(funcionario);
    }
}

