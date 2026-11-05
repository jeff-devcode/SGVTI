using Microsoft.AspNetCore.Mvc;
using SGVTI.DTOs.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Controllers;

/// <summary>Gestión de Turnos de Atención (PostgreSQL)</summary>
[ApiController]
[Route("[controller]")]
[Produces("application/json")]
public class TurnosController : ControllerBase
{
    private readonly ITurnoPgService _service;

    public TurnosController(ITurnoPgService service)
    {
        _service = service;
    }

    /// <summary>Lista turnos del día con filtros opcionales</summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<PgTurnoResponseDto>>> GetTurnosDia(
        [FromQuery] DateTime? fecha,
        [FromQuery] int? salaId,
        [FromQuery] string? estado)
    {
        var result = await _service.GetTurnosDiaAsync(fecha, salaId, estado);
        return Ok(result);
    }

    /// <summary>Obtiene un turno por ID</summary>
    [HttpGet("{id:int}")]
    public async Task<ActionResult<PgTurnoResponseDto>> GetById(int id)
    {
        var result = await _service.GetByIdAsync(id);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Obtiene la cola de espera (estado EnEspera), con filtro opcional por sala</summary>
    [HttpGet("cola-espera")]
    public async Task<ActionResult<IEnumerable<PgTurnoResponseDto>>> GetColaEspera([FromQuery] int? salaId)
    {
        var result = await _service.GetColaEsperaAsync(salaId);
        return Ok(result);
    }

    /// <summary>Obtiene los turnos para pantalla pública (estado Llamado/EnAtencion)</summary>
    [HttpGet("pantalla-publica")]
    public async Task<ActionResult<IEnumerable<PgTurnoPublicoDto>>> GetPantallaPublica([FromQuery] int limite = 20)
    {
        var result = await _service.GetPantallaPublicaAsync(limite);
        return Ok(result);
    }

    /// <summary>Obtiene el resumen diario de turnos por estado y sala</summary>
    [HttpGet("resumen-diario")]
    public async Task<ActionResult<PgResumenDiarioDto>> GetResumenDiario([FromQuery] DateTime? fecha)
    {
        var result = await _service.GetResumenDiarioAsync(fecha);
        return Ok(result);
    }

    /// <summary>Registra un nuevo turno</summary>
    [HttpPost]
    public async Task<ActionResult<PgTurnoResponseDto>> Registrar([FromBody] PgTurnoCreateDto dto)
    {
        var result = await _service.RegistrarTurnoAsync(dto);
        return CreatedAtAction(nameof(GetById), new { id = result.IdTurno }, result);
    }

    /// <summary>Llama a un turno (estado → Llamado)</summary>
    [HttpPut("{id:int}/llamar")]
    public async Task<ActionResult<PgTurnoResponseDto>> Llamar(int id, [FromBody] PgTurnoCambioEstadoDto dto)
    {
        var result = await _service.LlamarTurnoAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Inicia la atención de un turno (estado → EnAtencion)</summary>
    [HttpPut("{id:int}/iniciar-atencion")]
    public async Task<ActionResult<PgTurnoResponseDto>> IniciarAtencion(int id, [FromBody] PgTurnoCambioEstadoDto dto)
    {
        var result = await _service.IniciarAtencionAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Finaliza la atención de un turno (estado → Atendido)</summary>
    [HttpPut("{id:int}/finalizar")]
    public async Task<ActionResult<PgTurnoResponseDto>> Finalizar(int id, [FromBody] PgTurnoCambioEstadoDto dto)
    {
        var result = await _service.FinalizarAtencionAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Marca un turno como No Presentado</summary>
    [HttpPut("{id:int}/no-presentado")]
    public async Task<ActionResult<PgTurnoResponseDto>> NoPresentado(int id, [FromBody] PgTurnoCambioEstadoDto dto)
    {
        var result = await _service.MarcarNoPresentadoAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }

    /// <summary>Cancela un turno</summary>
    [HttpPut("{id:int}/cancelar")]
    public async Task<ActionResult<PgTurnoResponseDto>> Cancelar(int id, [FromBody] PgTurnoCambioEstadoDto dto)
    {
        var result = await _service.CancelarTurnoAsync(id, dto);
        return result is null ? NotFound() : Ok(result);
    }
}
