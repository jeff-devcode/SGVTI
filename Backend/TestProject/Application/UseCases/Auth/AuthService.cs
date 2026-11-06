using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.Auth;
using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Data.Persistence;
using SGVTI.Data.Repositories;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Auth;

public class AuthService : IAuthService
{
    private readonly IFuncionarioRepository _repository;
    private readonly IPasswordHashService _passwordHashService;
    private readonly ITokenService _tokenService;
    private readonly ApplicationDbContext _dbContext;

    public AuthService(
        IFuncionarioRepository repository,
        IPasswordHashService passwordHashService,
        ITokenService tokenService,
        ApplicationDbContext dbContext)
    {
        _repository = repository;
        _passwordHashService = passwordHashService;
        _tokenService = tokenService;
        _dbContext = dbContext;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterFuncionarioDto dto, CancellationToken cancellationToken = default)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();

        var existe = await _repository.ExistsCedulaAsync(nac, dto.NcedulaIdent, cancellationToken);
        if (existe)
        {
            throw new InvalidOperationException($"Ya existe un funcionario registrado con la cédula {nac}-{dto.NcedulaIdent}.");
        }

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

        funcionario.SpasswordHash = _passwordHashService.HashPassword(funcionario, dto.Password);

        var nuevo = await _repository.AddAsync(funcionario, cancellationToken);
        var token = _tokenService.GenerateToken(nuevo, out var expiresInSeconds);

        return new AuthResponseDto
        {
            Success = true,
            Mensaje = "Funcionario registrado exitosamente.",
            Token = token,
            TokenType = "Bearer",
            ExpiresInSeconds = expiresInSeconds,
            Funcionario = MapToDto(nuevo)
        };
    }

    public async Task<AuthResponseDto?> LoginAsync(LoginDto dto, CancellationToken cancellationToken = default)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();

        var funcionario = await _repository.GetByCedulaAsync(nac, dto.NcedulaIdent, cancellationToken);
        if (funcionario == null || !funcionario.Benabled)
        {
            return null;
        }

        var valida = _passwordHashService.VerifyPassword(funcionario, funcionario.SpasswordHash, dto.Password);
        if (!valida)
        {
            return null;
        }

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

    private static FuncionarioResponseDto MapToDto(Funcionario f) => new()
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

