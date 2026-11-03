using Microsoft.AspNetCore.Mvc;
using SGVTI.Core.Enums;
using SGVTI.DTOs.Common;
using SGVTI.DTOs.Turnos;
using SGVTI.Services.Interfaces;

namespace SGVTI.Controllers;

/// <summary>
/// Controlador para el registro, asignación, llamado y control de turnos de atención.
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Produces("application/json")]
public class TurnosController : ControllerBase
{
    private readonly ITurnoAtencionService _turnoService;

    public TurnosController(ITurnoAtencionService turnoService)
    {
        _turnoService = turnoService ?? throw new ArgumentNullException(nameof(turnoService));
    }

    /// <summary>
    /// Consulta los turnos del día con filtros opcionales de sala y estado.
    /// </summary>
    /// <param name="fecha">Fecha a consultar (formato AAAA-MM-DD, por defecto hoy).</param>
    /// <param name="sala">Filtrar por nombre de sala.</param>
    /// <param name="estado">Filtrar por estado del turno.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Lista de turnos correspondientes.</returns>
    [HttpGet]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<TurnoResponseDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] DateOnly? fecha,
        [FromQuery] string? sala,
        [FromQuery] EstadoTurno? estado,
        CancellationToken cancellationToken)
    {
        var result = await _turnoService.GetTurnosDelDiaAsync(fecha, sala, estado, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Obtiene un turno específico por su identificador.
    /// </summary>
    /// <param name="id">Identificador único del turno.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Detalle del turno y visitante asignado.</returns>
    [HttpGet("{id:long}")]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetById(long id, CancellationToken cancellationToken)
    {
        var result = await _turnoService.GetByIdAsync(id, cancellationToken);
        if (!result.Success)
        {
            return NotFound(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Visualiza la cola de turnos en espera para ser llamados, ordenados por prioridad y llegada.
    /// </summary>
    /// <param name="sala">Filtro opcional por sala de atención.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Lista de turnos pendientes en sala.</returns>
    [HttpGet("cola-espera")]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<TurnoResponseDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetColaEspera([FromQuery] string? sala, CancellationToken cancellationToken)
    {
        var result = await _turnoService.GetColaEsperaAsync(sala, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Endpoint optimizado para la pantalla pública de llamados en salas de espera.
    /// No incluye datos personales confidenciales del ciudadano.
    /// </summary>
    /// <param name="limite">Cantidad máxima de últimos llamados a mostrar (por defecto 10).</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Lista de turnos convocados y en atención.</returns>
    [HttpGet("pantalla-publica")]
    [ProducesResponseType(typeof(ApiResponse<IReadOnlyList<TurnoPublicoDto>>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPantallaPublica([FromQuery] int limite = 10, CancellationToken cancellationToken = default)
    {
        var result = await _turnoService.GetPantallaPublicaAsync(limite, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Obtiene indicadores y estadísticas operativas de la jornada actual (turnos emitidos, atendidos, pendientes, etc.).
    /// </summary>
    /// <param name="fecha">Fecha opcional a evaluar.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Resumen diario de atención.</returns>
    [HttpGet("resumen-diario")]
    [ProducesResponseType(typeof(ApiResponse<ResumenDiarioDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetResumenDiario([FromQuery] DateOnly? fecha, CancellationToken cancellationToken)
    {
        var result = await _turnoService.GetResumenDiarioAsync(fecha, cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Registra la llegada de un visitante y genera su número de turno correlativo.
    /// </summary>
    /// <param name="dto">Datos del turno y visitante.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Turno generado con su código (ej. T-001).</returns>
    [HttpPost]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> RegistrarTurno([FromBody] TurnoCreateDto dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<TurnoResponseDto>.Fail("Datos del turno inválidos."));
        }

        var result = await _turnoService.RegistrarTurnoAsync(dto, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return CreatedAtAction(nameof(GetById), new { id = result.Data!.Id }, result);
    }

    /// <summary>
    /// Permite al funcionario de sala convocar o llamar a un turno en espera.
    /// </summary>
    /// <param name="id">ID del turno a llamar.</param>
    /// <param name="dto">Datos del funcionario convocante.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Turno actualizado con estado 'Llamado'.</returns>
    [HttpPut("{id:long}/llamar")]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> LlamarTurno(long id, [FromBody] TurnoLlamarDto dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<TurnoResponseDto>.Fail("Datos del llamado inválidos."));
        }

        var result = await _turnoService.LlamarTurnoAsync(id, dto, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Registra el inicio efectivo de la atención cuando el ciudadano se presenta ante el funcionario.
    /// </summary>
    /// <param name="id">ID del turno.</param>
    /// <param name="funcionario">Nombre opcional del funcionario que atiende.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Turno con estado 'EnAtencion'.</returns>
    [HttpPut("{id:long}/iniciar")]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> IniciarAtencion(long id, [FromQuery] string? funcionario, CancellationToken cancellationToken)
    {
        var result = await _turnoService.IniciarAtencionAsync(id, funcionario, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Registra la finalización de la atención del trámite.
    /// </summary>
    /// <param name="id">ID del turno.</param>
    /// <param name="observaciones">Observaciones o notas de culminación.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Turno con estado 'Atendido'.</returns>
    [HttpPut("{id:long}/finalizar")]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> FinalizarAtencion(long id, [FromQuery] string? observaciones, CancellationToken cancellationToken)
    {
        var result = await _turnoService.FinalizarAtencionAsync(id, observaciones, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Deja constancia de que el visitante no acudió al llamado del funcionario.
    /// </summary>
    /// <param name="id">ID del turno.</param>
    /// <param name="observaciones">Justificación o notas de la no presentación.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Turno con estado 'NoPresentado'.</returns>
    [HttpPut("{id:long}/no-presentado")]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> RegistrarNoPresentado(long id, [FromQuery] string? observaciones, CancellationToken cancellationToken)
    {
        var result = await _turnoService.RegistrarNoPresentadoAsync(id, observaciones, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Transiciona el turno a un estado específico dentro del flujo de atención.
    /// </summary>
    /// <param name="id">ID del turno.</param>
    /// <param name="dto">Nuevo estado y observaciones.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Turno con su nuevo estado.</returns>
    [HttpPut("{id:long}/cambiar-estado")]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CambiarEstado(long id, [FromBody] TurnoCambiarEstadoDto dto, CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ApiResponse<TurnoResponseDto>.Fail("Datos de cambio de estado inválidos."));
        }

        var result = await _turnoService.CambiarEstadoAsync(id, dto, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }

    /// <summary>
    /// Reasigna o transfiere el turno a otra sala de atención, conservando la trazabilidad.
    /// </summary>
    /// <param name="id">ID del turno a transferir.</param>
    /// <param name="nuevaSala">Nombre de la sala de destino.</param>
    /// <param name="motivo">Motivo o justificación del traslado.</param>
    /// <param name="funcionario">Funcionario que autoriza el traslado.</param>
    /// <param name="cancellationToken">Token de cancelación.</param>
    /// <returns>Turno reasignado con nuevo número para la sala destino.</returns>
    [HttpPost("{id:long}/transferir")]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ApiResponse<TurnoResponseDto>), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> TransferirSala(
        long id,
        [FromQuery] string nuevaSala,
        [FromQuery] string? motivo,
        [FromQuery] string? funcionario,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(nuevaSala))
        {
            return BadRequest(ApiResponse<TurnoResponseDto>.Fail("Debe especificar la nueva sala de destino."));
        }

        var result = await _turnoService.TransferirSalaAsync(id, nuevaSala, motivo, funcionario, cancellationToken);
        if (!result.Success)
        {
            return BadRequest(result);
        }

        return Ok(result);
    }
}

