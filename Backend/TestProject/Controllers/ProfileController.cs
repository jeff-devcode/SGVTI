using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.DTOs.Profile;
using SGVTI.Services.Auth;

namespace SGVTI.Controllers;

/// <summary>
/// Controlador para la gestión del perfil del funcionario y cambio seguro de contraseña
/// </summary>
[ApiController]
[Route("profile")]
[Route("api/profile")]
[Produces("application/json")]
public class ProfileController : ControllerBase
{
    private readonly IProfileService _profileService;

    public ProfileController(IProfileService profileService)
    {
        _profileService = profileService;
    }

    /// <summary>
    /// Permite al funcionario cambiar su contraseña actual verificando su clave anterior
    /// </summary>
    /// <param name="dto">Contraseña actual y nueva contraseña</param>
    /// <param name="cancellationToken">Token de cancelación</param>
    /// <returns>Mensaje de confirmación</returns>
    [HttpPut("change-password")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordDto dto, 
        CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        // Obtener el ID del funcionario desde el Token JWT o desde el DTO
        int funcionarioId = 0;
        var subClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        if (!string.IsNullOrEmpty(subClaim) && int.TryParse(subClaim, out var idFromToken))
        {
            funcionarioId = idFromToken;
        }
        else if (dto.FuncionarioId.HasValue && dto.FuncionarioId.Value > 0)
        {
            funcionarioId = dto.FuncionarioId.Value;
        }

        if (funcionarioId <= 0)
        {
            return Unauthorized(new 
            { 
                success = false, 
                mensaje = "Debe proporcionar un token de autorización Bearer válido o especificar el identificador del funcionario." 
            });
        }

        try
        {
            await _profileService.ChangePasswordAsync(funcionarioId, dto, cancellationToken);
            return Ok(new 
            { 
                success = true, 
                mensaje = "Contraseña actualizada exitosamente." 
            });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { success = false, mensaje = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { success = false, mensaje = ex.Message });
        }
    }

    /// <summary>
    /// Obtiene los datos del perfil del funcionario actualmente autenticado
    /// </summary>
    /// <param name="cancellationToken">Token de cancelación</param>
    /// <returns>Datos del funcionario autenticado</returns>
    [HttpGet("me")]
    [ProducesResponseType(typeof(PgFuncionarioResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PgFuncionarioResponseDto>> GetCurrentProfile(CancellationToken cancellationToken)
    {
        var subClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(subClaim) || !int.TryParse(subClaim, out var funcionarioId))
        {
            return Unauthorized(new { success = false, mensaje = "Sesión no autenticada o token inválido." });
        }

        var profile = await _profileService.GetProfileAsync(funcionarioId, cancellationToken);
        if (profile == null)
        {
            return NotFound(new { success = false, mensaje = "Funcionario no encontrado." });
        }

        return Ok(profile);
    }
}

