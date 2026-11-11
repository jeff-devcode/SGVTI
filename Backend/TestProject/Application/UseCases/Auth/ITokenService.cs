using System.Security.Claims;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Auth;

public interface ITokenService
{
    string GenerateToken(Funcionario funcionario, out int expiresInSeconds, bool requierePreguntasSeguridad = false);
    ClaimsPrincipal? ValidateToken(string token);
}

