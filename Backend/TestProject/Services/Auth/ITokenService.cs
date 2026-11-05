using System.Security.Claims;
using SGVTI.Core.Entities.Postgres;

namespace SGVTI.Services.Auth;

/// <summary>
/// Contrato para generación y validación de tokens JWT
/// </summary>
public interface ITokenService
{
    string GenerateToken(Funcionario funcionario, out int expiresInSeconds);
    ClaimsPrincipal? ValidateToken(string token);
}

