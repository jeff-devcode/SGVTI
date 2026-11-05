using Microsoft.EntityFrameworkCore;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Data;
using SGVTI.DTOs.Auth;
using SGVTI.DTOs.Postgres;
using SGVTI.Repositories.Postgres.Interfaces;

namespace SGVTI.Services.Auth;

/// <summary>
/// Implementación de la lógica de negocio para registro y login de funcionarios
/// </summary>
public class AuthService : IAuthService
{
    private readonly IFuncionarioPgRepository _repository;
    private readonly IPasswordHashService _passwordHashService;
    private readonly ITokenService _tokenService;
    private readonly SgvtiPostgresDbContext _dbContext;

    public AuthService(
        IFuncionarioPgRepository repository,
        IPasswordHashService passwordHashService,
        ITokenService tokenService,
        SgvtiPostgresDbContext dbContext)
    {
        _repository = repository;
        _passwordHashService = passwordHashService;
        _tokenService = tokenService;
        _dbContext = dbContext;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterFuncionarioDto dto, CancellationToken cancellationToken = default)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();

        // 1. Validar que no exista un funcionario con la misma cédula
        var existe = await _repository.ExistsCedulaAsync(nac, dto.NcedulaIdent, cancellationToken);
        if (existe)
        {
            throw new InvalidOperationException($"Ya existe un funcionario registrado con la cédula {nac}-{dto.NcedulaIdent}.");
        }

        // 2. Validar que el rol y la sala existan
        var rolExiste = await _dbContext.Roles.AnyAsync(r => r.IdRol == dto.RolId && r.Benabled, cancellationToken);
        if (!rolExiste)
        {
            throw new InvalidOperationException($"El rol con ID {dto.RolId} no existe o no se encuentra activo.");
        }

        var salaExiste = await _dbContext.Salas.AnyAsync(s => s.IdSala == dto.SalaId && s.Benabled, cancellationToken);
        if (!salaExiste)
        {
            throw new InvalidOperationException($"La sala con ID {dto.SalaId} no existe o no se encuentra activa.");
        }

        // 3. Crear entidad preliminar para el hasheo
        var funcionario = new Funcionario
        {
            Snacionalidad = nac,
            NcedulaIdent = dto.NcedulaIdent,
            SprimerNombre = dto.SprimerNombre.Trim(),
            SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim(),
            SprimerApellido = dto.SprimerApellido.Trim(),
            SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim(),
            RolId = dto.RolId,
            SalaId = dto.SalaId,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };

        // 4. Hasheo seguro de la contraseña (PBKDF2 HMAC-SHA512)
        funcionario.SpasswordHash = _passwordHashService.HashPassword(funcionario, dto.Password);

        // 5. Guardar mediante la capa de repositorio
        var nuevo = await _repository.AddAsync(funcionario, cancellationToken);

        // 6. Generar JWT
        var token = _tokenService.GenerateToken(nuevo, out var expiresInSeconds);

        return new AuthResponseDto
        {
            Success = true,
            Mensaje = "Funcionario registrado y autenticado exitosamente.",
            Token = token,
            TokenType = "Bearer",
            ExpiresInSeconds = expiresInSeconds,
            Funcionario = MapToDto(nuevo)
        };
    }

    public async Task<AuthResponseDto?> LoginAsync(LoginDto dto, CancellationToken cancellationToken = default)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();

        // 1. Buscar funcionario por cédula
        var funcionario = await _repository.GetByCedulaAsync(nac, dto.NcedulaIdent, cancellationToken);
        if (funcionario == null || !funcionario.Benabled)
        {
            return null; // Credenciales inválidas o inactivo
        }

        // 2. Verificar contraseña hasheada
        var valida = _passwordHashService.VerifyPassword(funcionario, funcionario.SpasswordHash, dto.Password);
        if (!valida)
        {
            return null;
        }

        // 3. Generar token de sesión JWT
        var token = _tokenService.GenerateToken(funcionario, out var expiresInSeconds);

        return new AuthResponseDto
        {
            Success = true,
            Mensaje = "Autenticación exitosa.",
            Token = token,
            TokenType = "Bearer",
            ExpiresInSeconds = expiresInSeconds,
            Funcionario = MapToDto(funcionario)
        };
    }

    private static PgFuncionarioResponseDto MapToDto(Funcionario f) => new()
    {
        IdFuncionario = f.IdFuncionario,
        Snacionalidad = f.Snacionalidad,
        NcedulaIdent = f.NcedulaIdent,
        CedulaCompleta = f.CedulaCompleta,
        SprimerNombre = f.SprimerNombre,
        SsegundoNombre = f.SsegundoNombre,
        SprimerApellido = f.SprimerApellido,
        SsegundoApellido = f.SsegundoApellido,
        NombreCompleto = f.NombreCompleto,
        RolId = f.RolId,
        NombreRol = f.Rol?.Sdescripcion ?? string.Empty,
        SalaId = f.SalaId,
        NombreSala = f.Sala?.Snombre ?? string.Empty,
        Benabled = f.Benabled,
        DfechaCreacion = f.DfechaCreacion
    };
}

