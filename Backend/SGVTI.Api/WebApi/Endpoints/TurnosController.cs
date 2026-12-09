using Microsoft.AspNetCore.Mvc;
using SGVTI.Application.DTOs.Turnos;
using SGVTI.Application.UseCases.Turnos;

namespace SGVTI.WebApi.Endpoints;

[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class TurnosController : ControllerBase
{
    private readonly ITurnoService _service;

    public TurnosController(ITurnoService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TurnoResponseDto>>> GetTurnosDia(
        [FromQuery] DateTime? fecha,
        [FromQuery] int? salaId,
        [FromQuery] string? estado,
        [FromQuery] int? funcionarioId)
    {
        var result = await _service.GetTurnosDiaAsync(fecha, salaId, estado, funcionarioId);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TurnoResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpGet("cola-espera")]
    public async Task<ActionResult<IEnumerable<TurnoResponseDto>>> GetColaEspera([FromQuery] int? salaId)
    {
        var result = await _service.GetColaEsperaAsync(salaId);
        return Ok(result);
    }

    [HttpGet("pantalla-publica")]
    public async Task<ActionResult<IEnumerable<TurnoPublicoDto>>> GetPantallaPublica([FromQuery] int limite = 20)
    {
        var result = await _service.GetPantallaPublicaAsync(limite);
        return Ok(result);
    }

    [HttpGet("resumen-diario")]
    public async Task<ActionResult<ResumenDiarioDto>> GetResumenDiario([FromQuery] DateTime? fecha)
    {
        var result = await _service.GetResumenDiarioAsync(fecha);
        return Ok(result);
    }

    [HttpPost]
    public async Task<ActionResult<TurnoResponseDto>> Registrar([FromBody] TurnoCreateDto dto)
    {
        var result = await _service.RegistrarTurnoAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdTurno }, result);
    }

    [HttpPut("{id:int}/llamar")]
    public async Task<ActionResult<TurnoResponseDto>> Llamar(int id, [FromBody] TurnoCambioEstadoDto dto)
    {
        var result = await _service.LlamarTurnoAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>
    /// Toma y llama atómicamente el siguiente turno en espera de la sala.
    /// Si otro agente se adelanta, reintenta con el siguiente de la cola.
    /// </summary>
    [HttpPost("llamar-siguiente")]
    public async Task<ActionResult<TurnoResponseDto>> LlamarSiguiente(
        [FromQuery] int salaId,
        [FromBody] TurnoCambioEstadoDto dto)
    {
        var result = await _service.LlamarSiguienteAsync(salaId, dto);
        return Ok(result);
    }

    [HttpPut("{id:int}/iniciar-atencion")]
    public async Task<ActionResult<TurnoResponseDto>> IniciarAtencion(int id, [FromBody] TurnoCambioEstadoDto dto)
    {
        var result = await _service.IniciarAtencionAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPut("{id:int}/finalizar")]
    public async Task<ActionResult<TurnoResponseDto>> Finalizar(int id, [FromBody] TurnoCambioEstadoDto dto)
    {
        var result = await _service.FinalizarAtencionAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPut("{id:int}/no-presentado")]
    public async Task<ActionResult<TurnoResponseDto>> NoPresentado(int id, [FromBody] TurnoCambioEstadoDto dto)
    {
        var result = await _service.MarcarNoPresentadoAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPut("{id:int}/cancelar")]
    public async Task<ActionResult<TurnoResponseDto>> Cancelar(int id, [FromBody] TurnoCambioEstadoDto dto)
    {
        var result = await _service.CancelarTurnoAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>
    /// Reasigna un turno llamado a otro agente. Solo administradores.
    /// </summary>
    [HttpPut("{id:int}/reasignar")]
    public async Task<ActionResult<TurnoResponseDto>> Reasignar(int id, [FromBody] TurnoReasignarDto dto)
    {
        var result = await _service.ReasignarTurnoAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>
    /// Marca el turno actual como transferido y crea un turno nuevo en la sala destino.
    /// Requiere un motivo activo asociado a la sala destino y permite indicar si el turno es prioritario.
    /// Solo administradores.
    /// </summary>
    [HttpPut("{id:int}/reasignar-atencion")]
    public async Task<ActionResult<TurnoResponseDto>> ReasignarAtencion(
        int id,
        [FromBody] TurnoReasignarAtencionDto dto)
    {
        var result = await _service.ReasignarAtencionAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}

