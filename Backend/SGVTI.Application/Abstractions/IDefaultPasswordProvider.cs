namespace SGVTI.Application.Abstractions;

/// <summary>
/// Puerto para obtener la contraseña por defecto usada al restablecer
/// credenciales, sin que la capa de aplicación dependa de IConfiguration.
/// </summary>
public interface IDefaultPasswordProvider
{
    string GetDefaultResetPassword();
}
