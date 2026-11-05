using SGVTI.Core.Entities.Postgres;

namespace SGVTI.Services.Auth;

/// <summary>
/// Contrato para el hasheo y verificación segura de contraseñas
/// </summary>
public interface IPasswordHashService
{
    string HashPassword(Funcionario funcionario, string password);
    bool VerifyPassword(Funcionario funcionario, string hashedPassword, string providedPassword);
}

