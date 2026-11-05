using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using SGVTI.Core.Entities.Postgres;

namespace SGVTI.Services.Auth;

/// <summary>
/// Implementación de seguridad para hasheo de contraseñas utilizando PBKDF2 (HMAC-SHA512)
/// de ASP.NET Core PasswordHasher con retrocompatibilidad para hashes legados o texto plano.
/// </summary>
public class PasswordHashService : IPasswordHashService
{
    private readonly PasswordHasher<Funcionario> _hasher = new();

    public string HashPassword(Funcionario funcionario, string password)
    {
        if (string.IsNullOrWhiteSpace(password))
            throw new ArgumentException("La contraseña no puede estar vacía.", nameof(password));

        return _hasher.HashPassword(funcionario, password);
    }

    public bool VerifyPassword(Funcionario funcionario, string hashedPassword, string providedPassword)
    {
        if (string.IsNullOrEmpty(hashedPassword) || string.IsNullOrEmpty(providedPassword))
            return false;

        // 1. Verificación primaria mediante ASP.NET Core PasswordHasher (PBKDF2 RFC 2898 con salt)
        try
        {
            var result = _hasher.VerifyHashedPassword(funcionario, hashedPassword, providedPassword);
            if (result == PasswordVerificationResult.Success || result == PasswordVerificationResult.SuccessRehashNeeded)
            {
                return true;
            }
        }
        catch
        {
            // Si el formato no coincide con el formato nativo de Identity (ej. hash legado), continúa a los fallbacks
        }

        // 2. Fallback: Verificación con SHA256 (común en migraciones de BD)
        using var sha256 = SHA256.Create();
        var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(providedPassword));
        var hexLower = Convert.ToHexString(bytes).ToLowerInvariant();
        var hexUpper = Convert.ToHexString(bytes);

        if (hashedPassword.Equals(hexLower, StringComparison.OrdinalIgnoreCase) ||
            hashedPassword.Equals(hexUpper, StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        // 3. Fallback: Comparación directa en caso de datos de prueba pre-existentes en texto plano
        if (hashedPassword == providedPassword)
        {
            return true;
        }

        return false;
    }
}

