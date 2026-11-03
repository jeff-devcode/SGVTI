using SGVTI.DTOs.Common;
using SGVTI.DTOs.Visitantes;

namespace SGVTI.Services.Interfaces;

/// <summary>
/// Contrato de lógica de negocio para la gestión de visitantes.
/// </summary>
public interface IVisitanteService
{
    Task<ApiResponse<VisitanteResponseDto>> GetByIdAsync(long id, CancellationToken cancellationToken = default);
    Task<ApiResponse<VisitanteResponseDto>> GetByDocumentoAsync(string documento, CancellationToken cancellationToken = default);
    Task<ApiResponse<IReadOnlyList<VisitanteResponseDto>>> SearchAsync(string? searchTerm, CancellationToken cancellationToken = default);
    Task<ApiResponse<VisitanteResponseDto>> CreateAsync(VisitanteCreateDto dto, CancellationToken cancellationToken = default);
    Task<ApiResponse<VisitanteResponseDto>> UpdateAsync(long id, VisitanteUpdateDto dto, CancellationToken cancellationToken = default);
    Task<ApiResponse<bool>> DeleteAsync(long id, CancellationToken cancellationToken = default);
}

