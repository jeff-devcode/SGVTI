using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Auth;
using SGVTI.Services.Auth;

namespace SGVTI.Controllers;

/// <summary>
/// Controlador de Autenticación y Registro de Funcionarios (PostgreSQL)
/// </summary>
[ApiController]
[Route("auth")]
[Route("api/auth")]
[Produces("application/json")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    /// <summary>
    /// Registra un nuevo funcionario con contraseña encriptada de forma segura (PBKDF2 HMAC-SHA512)
    /// </summary>
    /// <param name="dto">Datos del nuevo funcionario y credenciales</param>
    /// <param name="cancellationToken">Token de cancelación</param>
    /// <returns>Detalles del funcionario registrado y token JWT inicial</returns>
    [HttpPost("register")]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AuthResponseDto>> Register(
        [FromBody] RegisterFuncionarioDto dto, 
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            var result = await _authService.RegisterAsync(dto, cancellationToken);
            return StatusCode(StatusCodes.Status201Created, result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { success = false, mensaje = ex.Message });
        }
    }

    /// <summary>
    /// Autentica a un funcionario mediante su cédula y contraseña hasheada
    /// </summary>
    /// <param name="dto">Credenciales de acceso</param>
    /// <param name="cancellationToken">Token de cancelación</param>
    /// <returns>Token JWT y datos del funcionario autenticado</returns>
    [HttpPost("login")]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponseDto>> Login(
        [FromBody] LoginDto dto, 
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        var result = await _authService.LoginAsync(dto, cancellationToken);
        if (result == null)
        {
            return Unauthorized(new 
            { 
                success = false, 
                mensaje = "Cédula o contraseña inválida. Verifique sus credenciales." 
            });
        }

        return Ok(result);
    }
}
