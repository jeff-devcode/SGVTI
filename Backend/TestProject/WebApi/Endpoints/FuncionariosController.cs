using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Application.UseCases.Funcionarios;
using SGVTI.Domain.Abstractions;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class FuncionariosController : ControllerBase
{
    private readonly IFuncionarioService _service;
    private readonly ICurrentUserService _currentUserService;

    public FuncionariosController(IFuncionarioService service, ICurrentUserService currentUserService)
    {
        _service = service;
        _currentUserService = currentUserService;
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

    /// <summary>
    /// Restablece la contraseña de un funcionario a la clave por defecto ("Trabajo*2026").
    /// Operación administrativa protegida: exclusivamente permitida para el rol Administrador.
    /// </summary>
    /// <param name="id">ID numérico del funcionario objetivo</param>
    /// <param name="dto">Opcional: Contraseña personalizada. Si se omite o está vacía, se aplica "Trabajo*2026"</param>
    /// <param name="cancellationToken">Token de cancelación</param>
    [HttpPost("{id:int}/reset-password")]
    [HttpPut("{id:int}/reset-password")]
    [ProducesResponseType(typeof(ResetPasswordResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ResetPasswordResultDto>> ResetPassword(
        int id, 
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] ResetPasswordDto? dto = null, 
        CancellationToken cancellationToken = default)
    {
        if (!_currentUserService.IsAuthenticated)
        {
            return Unauthorized(new { success = false, mensaje = "Debe iniciar sesión para ejecutar esta acción." });
        }

        if (!_currentUserService.IsAdmin)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new 
            { 
                success = false, 
                mensaje = "Acceso denegado: solo los usuarios administradores pueden restablecer contraseñas." 
            });
        }

        try
        {
            var result = await _service.ResetPasswordAsync(id, dto?.NewPassword, cancellationToken);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { success = false, mensaje = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { success = false, mensaje = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { success = false, mensaje = ex.Message });
        }
    }
}

