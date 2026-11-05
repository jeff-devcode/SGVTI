using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Autenticación de Funcionarios (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class AuthController : ControllerBase
{
    private readonly IFuncionarioPgService _service;

    public AuthController(IFuncionarioPgService service)
    {
        _service = service;
    }

    /// <summary>Inicio de sesión para funcionarios</summary>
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

