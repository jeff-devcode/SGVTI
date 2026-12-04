using SGVTI.Application.DTOs.Auth;
using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Application.UseCases.Funcionarios;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Auth;

public class AuthService : IAuthService
{
    private readonly IFuncionarioRepository _repository;
    private readonly IRolRepository _rolRepository;
    private readonly ISalaRepository _salaRepository;
    private readonly IPasswordHashService _passwordHashService;
    private readonly ITokenService _tokenService;
    private readonly IFuncionarioPreguntaSeguridadRepository _funcionarioPreguntasRepo;

    public AuthService(
        IFuncionarioRepository repository, 
        IRolRepository rolRepository,
        ISalaRepository salaRepository,
        IPasswordHashService passwordHashService,
        ITokenService tokenService,
        IFuncionarioPreguntaSeguridadRepository funcionarioPreguntasRepo)
    {
        _repository = repository; 
        _rolRepository = rolRepository;
        _salaRepository = salaRepository;
        _passwordHashService = passwordHashService;
        _tokenService = tokenService;
        _funcionarioPreguntasRepo = funcionarioPreguntasRepo;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterFuncionarioDto dto, CancellationToken cancellationToken = default)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();

        var existe = await _repository.ExistsCedulaAsync(nac, dto.NcedulaIdent, cancellationToken);
        if (existe)
        {
            throw new InvalidOperationException($"Ya existe un funcionario registrado con la cédula {nac}-{dto.NcedulaIdent}.");
        }

        var rol = await _rolRepository.GetByIdAsync(dto.RolId, cancellationToken);
        if (rol == null || !rol.Benabled)
        {
            throw new InvalidOperationException($"El rol con ID {dto.RolId} no existe o no se encuentra activo.");
        }

        var esAgente = AliasFuncionario.EsRolAgenteAtencion(rol.Sdescripcion);
        Sala? sala;

        if (esAgente)
        {
            sala = await _salaRepository.GetByIdAsync(dto.SalaId, cancellationToken);
            if (sala == null || !sala.Benabled)
            {
                throw new InvalidOperationException($"La sala con ID {dto.SalaId} no existe o no se encuentra activa.");
            }
        }
        else
        {
            // Los roles que no son agente de atención se asignan a la sala "Otros".
            sala = await _salaRepository.GetByNombreAsync(SalasSistema.Otros, cancellationToken);

            if (sala == null)
            {
                sala = await _salaRepository.GetByIdAsync(dto.SalaId, cancellationToken);
                if (sala == null || !sala.Benabled)
                {
                    throw new InvalidOperationException(
                        $"No existe la sala '{SalasSistema.Otros}' y la sala con ID {dto.SalaId} no es válida.");
                }
            }
        }

        var prefijoAlias = esAgente
            ? null
            : AliasFuncionario.ObtenerPrefijoRol(rol.Sdescripcion);

        var alias = await AliasFuncionarioResolver.ResolverAsync(
            _repository,
            sala.IdSala,
            dto.SaliasFuncionario,
            prefijoRol: prefijoAlias,
            cancellationToken: cancellationToken);

        var funcionario = new Funcionario
        {
            Snacionalidad = nac,
            NcedulaIdent = dto.NcedulaIdent,
            SprimerNombre = dto.SprimerNombre.Trim(),
            SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim(),
            SprimerApellido = dto.SprimerApellido.Trim(),
            SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim(),
            RolId = dto.RolId,
            SalaId = sala.IdSala,
            Benabled = true,
            SaliasFuncionario = alias
        };

        funcionario.SpasswordHash = _passwordHashService.HashPassword(funcionario, dto.Password);

        await _repository.AddAsync(funcionario, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        var nuevo = await _repository.GetByIdWithDetailsAsync(funcionario.IdFuncionario, cancellationToken);
        var token = _tokenService.GenerateToken(nuevo ?? funcionario, out var expiresInSeconds, requierePreguntasSeguridad: false);

        return new AuthResponseDto
        {
            Success = true,
            Mensaje = "Funcionario registrado exitosamente. La configuración de preguntas de seguridad es opcional.",
            Token = token,
            TokenType = "Bearer",
            ExpiresInSeconds = expiresInSeconds,
            Funcionario = MapToDto(nuevo ?? funcionario),
            RequiereConfigurarPreguntasSeguridad = false,
            TotalPreguntasSeguridadConfiguradas = 0
        };
    }

    public async Task<AuthResponseDto?> LoginAsync(LoginDto dto, CancellationToken cancellationToken = default)
    {
        // El inicio de sesión puede resolverse por alias (usuario) o por cédula de identidad.
        var alias = (dto.SaliasFuncionario ?? string.Empty).Trim();
        Funcionario? funcionario = null;

        if (!string.IsNullOrWhiteSpace(alias))
        {
            funcionario = await _repository.GetByAliasAsync(alias, cancellationToken);

            // Compatibilidad: si el usuario escribió su cédula en el campo de alias,
            // se intenta resolver también como documento de identidad.
            if (funcionario is null &&
                int.TryParse(alias, out var cedulaEnAlias) &&
                cedulaEnAlias > 0)
            {
                funcionario = await BuscarPorCedulaConPasswordAsync(cedulaEnAlias, dto, cancellationToken);
            }
        }

        if (funcionario is null && dto.NcedulaIdent is > 0)
        {
            funcionario = await BuscarPorCedulaConPasswordAsync(dto.NcedulaIdent.Value, dto, cancellationToken);
        }

        if (funcionario is null || !funcionario.Benabled)
        {
            return null;
        }

        // Validación de la contraseña para cualquier medio de identificación (alias o cédula).
        if (!_passwordHashService.VerifyPassword(funcionario, funcionario.SpasswordHash, dto.Password))
        {
            return null;
        }

        // Exigencia de preguntas de seguridad deshabilitada: el acceso no se restringe.
        var preguntasCount = await _funcionarioPreguntasRepo.CountByFuncionarioIdAsync(funcionario.IdFuncionario, cancellationToken);
        var requierePreguntas = false;

        var token = _tokenService.GenerateToken(
            funcionario,
            out var expiresInSeconds,
            requierePreguntas,
            dto.EsEscritorio);

        return new AuthResponseDto
        {
            Success = true,
            Mensaje = requierePreguntas
                ? "Autenticación exitosa. Exhortación de seguridad: Debe configurar sus preguntas de seguridad para habilitar el acceso total."
                : "Autenticación exitosa.",
            Token = token,
            TokenType = "Bearer",
            ExpiresInSeconds = expiresInSeconds,
            Funcionario = MapToDto(funcionario),
            RequiereConfigurarPreguntasSeguridad = requierePreguntas,
            TotalPreguntasSeguridadConfiguradas = preguntasCount
        };
    }

    private async Task<Funcionario?> BuscarPorCedulaConPasswordAsync(
        int cedula,
        LoginDto dto,
        CancellationToken cancellationToken)
    {
        var candidatos = await _repository.GetByCedulaAsync(cedula, cancellationToken);
        if (candidatos.Count == 0)
        {
            return null;
        }

        // La nacionalidad es solo una pista de compatibilidad con clientes antiguos.
        var pista = string.IsNullOrWhiteSpace(dto.Snacionalidad)
            ? null
            : dto.Snacionalidad.Trim().ToUpperInvariant();

        return candidatos
            .Where(f => f.Benabled)
            .OrderByDescending(f => pista is not null && f.Snacionalidad == pista)
            .ThenBy(f => f.Snacionalidad)
            .ThenBy(f => f.IdFuncionario)
            .FirstOrDefault(f => _passwordHashService.VerifyPassword(f, f.SpasswordHash, dto.Password));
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
        DfechaCreacion = f.DfechaCreacion,
        SaliasFuncionario = f.SaliasFuncionario
    };
}
