using SGVTI.Core.Entities;
using SGVTI.DTOs.Common;
using SGVTI.DTOs.Visitantes;
using SGVTI.Repositories.Interfaces;
using SGVTI.Services.Interfaces;

namespace SGVTI.Services.Implementations;

public class VisitanteService : IVisitanteService
{
    private readonly IUnitOfWork _unitOfWork;
    private readonly ILogger<VisitanteService> _logger;

    public VisitanteService(IUnitOfWork unitOfWork, ILogger<VisitanteService> logger)
    {
        _unitOfWork = unitOfWork ?? throw new ArgumentNullException(nameof(unitOfWork));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    public async Task<ApiResponse<VisitanteResponseDto>> GetByIdAsync(long id, CancellationToken cancellationToken = default)
    {
        var visitante = await _unitOfWork.Visitantes.GetWithTurnosAsync(id, cancellationToken);
        if (visitante == null)
        {
            return ApiResponse<VisitanteResponseDto>.Fail($"No se encontró el visitante con ID {id}.");
        }

        return ApiResponse<VisitanteResponseDto>.Ok(MapToDto(visitante));
    }

    public async Task<ApiResponse<VisitanteResponseDto>> GetByDocumentoAsync(string documento, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(documento))
        {
            return ApiResponse<VisitanteResponseDto>.Fail("Debe ingresar un documento válido.");
        }

        var visitante = await _unitOfWork.Visitantes.GetByDocumentoAsync(documento, cancellationToken);
        if (visitante == null)
        {
            return ApiResponse<VisitanteResponseDto>.Fail($"No se encontró ningún visitante con el documento '{documento}'.");
        }

        return ApiResponse<VisitanteResponseDto>.Ok(MapToDto(visitante));
    }

    public async Task<ApiResponse<IReadOnlyList<VisitanteResponseDto>>> SearchAsync(string? searchTerm, CancellationToken cancellationToken = default)
    {
        var visitantes = await _unitOfWork.Visitantes.SearchAsync(searchTerm ?? string.Empty, cancellationToken);
        var dtos = visitantes.Select(MapToDto).ToList();
        return ApiResponse<IReadOnlyList<VisitanteResponseDto>>.Ok(dtos);
    }

    public async Task<ApiResponse<VisitanteResponseDto>> CreateAsync(VisitanteCreateDto dto, CancellationToken cancellationToken = default)
    {
        var cleanDoc = dto.Documento.Trim().ToUpperInvariant();
        var existe = await _unitOfWork.Visitantes.ExistsAsync(v => v.Documento.ToUpper() == cleanDoc, cancellationToken);

        if (existe)
        {
            return ApiResponse<VisitanteResponseDto>.Fail($"Ya existe un visitante registrado con el documento '{cleanDoc}'.");
        }

        var visitante = new Visitante
        {
            Documento = cleanDoc,
            Nombres = dto.Nombres.Trim(),
            Apellidos = dto.Apellidos.Trim(),
            Telefono = dto.Telefono?.Trim(),
            CorreoElectronico = dto.CorreoElectronico?.Trim().ToLowerInvariant(),
            FechaCreacion = DateTime.UtcNow
        };

        await _unitOfWork.Visitantes.AddAsync(visitante, cancellationToken);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Visitante creado exitosamente con ID {Id} y Documento {Doc}", visitante.Id, visitante.Documento);

        return ApiResponse<VisitanteResponseDto>.Ok(MapToDto(visitante), "Visitante registrado exitosamente.");
    }

    public async Task<ApiResponse<VisitanteResponseDto>> UpdateAsync(long id, VisitanteUpdateDto dto, CancellationToken cancellationToken = default)
    {
        var visitante = await _unitOfWork.Visitantes.GetByIdAsync(id, cancellationToken);
        if (visitante == null)
        {
            return ApiResponse<VisitanteResponseDto>.Fail($"No se encontró el visitante con ID {id}.");
        }

        visitante.Nombres = dto.Nombres.Trim();
        visitante.Apellidos = dto.Apellidos.Trim();
        visitante.Telefono = dto.Telefono?.Trim();
        visitante.CorreoElectronico = dto.CorreoElectronico?.Trim().ToLowerInvariant();

        _unitOfWork.Visitantes.Update(visitante);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Visitante con ID {Id} actualizado correctamente", id);

        return ApiResponse<VisitanteResponseDto>.Ok(MapToDto(visitante), "Visitante actualizado exitosamente.");
    }

    public async Task<ApiResponse<bool>> DeleteAsync(long id, CancellationToken cancellationToken = default)
    {
        var visitante = await _unitOfWork.Visitantes.GetWithTurnosAsync(id, cancellationToken);
        if (visitante == null)
        {
            return ApiResponse<bool>.Fail($"No se encontró el visitante con ID {id}.");
        }

        if (visitante.Turnos.Any())
        {
            return ApiResponse<bool>.Fail("No se puede eliminar el visitante porque cuenta con turnos históricos o activos asociados.");
        }

        _unitOfWork.Visitantes.Delete(visitante);
        await _unitOfWork.CompleteAsync(cancellationToken);

        _logger.LogInformation("Visitante con ID {Id} eliminado", id);

        return ApiResponse<bool>.Ok(true, "Visitante eliminado exitosamente.");
    }

    private static VisitanteResponseDto MapToDto(Visitante v)
    {
        return new VisitanteResponseDto
        {
            Id = v.Id,
            Documento = v.Documento,
            Nombres = v.Nombres,
            Apellidos = v.Apellidos,
            NombreCompleto = v.NombreCompleto,
            Telefono = v.Telefono,
            CorreoElectronico = v.CorreoElectronico,
            FechaCreacion = v.FechaCreacion,
            TotalTurnos = v.Turnos?.Count ?? 0
        };
    }
}

