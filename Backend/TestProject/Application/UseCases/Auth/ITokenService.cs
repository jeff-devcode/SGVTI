using System.Security.Claims;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Auth;

public interface ITokenService
{
    string GenerateToken(Funcionario funcionario, out int expiresInSeconds);
    ClaimsPrincipal? ValidateToken(string token);
}

