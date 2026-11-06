using Microsoft.EntityFrameworkCore;
using SGVTI.Application.DTOs.Funcionarios;
using SGVTI.Application.UseCases.Auth;
using SGVTI.Data.Persistence;
using SGVTI.Domain.Entities;

namespace SGVTI.Application.UseCases.Funcionarios;

public interface IFuncionarioService
{
    Task<IEnumerable<FuncionarioResponseDto>> GetAllAsync(bool soloActivos = true);
    Task<FuncionarioResponseDto?> GetByIdAsync(int id);
    Task<FuncionarioResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula);
    Task<FuncionarioResponseDto> CreateAsync(FuncionarioCreateDto dto);
    Task<FuncionarioResponseDto?> UpdateAsync(int id, FuncionarioUpdateDto dto);
}

public class FuncionarioService : IFuncionarioService
{
    private readonly ApplicationDbContext _db;
    private readonly IPasswordHashService _passwordHashService;

    public FuncionarioService(ApplicationDbContext db, IPasswordHashService passwordHashService)
    {
        _db = db;
        _passwordHashService = passwordHashService;
    }

    public async Task<IEnumerable<FuncionarioResponseDto>> GetAllAsync(bool soloActivos = true)
    {
        var query = _db.Funcionarios.AsNoTracking().Include(f => f.Rol).Include(f => f.Sala);
        IQueryable<Funcionario> filtrado = soloActivos ? query.Where(f => f.Benabled) : query;

        return await filtrado.OrderBy(f => f.SprimerApellido).Select(f => MapToDto(f)).ToListAsync();
    }

    public async Task<FuncionarioResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Funcionarios.AsNoTracking()
            .Include(f => f.Rol).Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.IdFuncionario == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<FuncionarioResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula)
    {
        var nac = nacionalidad.Trim().ToUpper();
        var entity = await _db.Funcionarios.AsNoTracking()
            .Include(f => f.Rol).Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.Snacionalidad == nac && f.NcedulaIdent == cedula);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<FuncionarioResponseDto> CreateAsync(FuncionarioCreateDto dto)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();
        var entity = new Funcionario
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

        entity.SpasswordHash = _passwordHashService.HashPassword(entity, dto.SpasswordHash);

        _db.Funcionarios.Add(entity);
        await _db.SaveChangesAsync();

        await _db.Entry(entity).Reference(e => e.Rol).LoadAsync();
        await _db.Entry(entity).Reference(e => e.Sala).LoadAsync();
        return MapToDto(entity);
    }

    public async Task<FuncionarioResponseDto?> UpdateAsync(int id, FuncionarioUpdateDto dto)
    {
        var entity = await _db.Funcionarios.Include(f => f.Rol).Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.IdFuncionario == id);
        if (entity is null) return null;

        entity.SprimerNombre = dto.SprimerNombre.Trim();
        entity.SsegundoNombre = string.IsNullOrWhiteSpace(dto.SsegundoNombre) ? null : dto.SsegundoNombre.Trim();
        entity.SprimerApellido = dto.SprimerApellido.Trim();
        entity.SsegundoApellido = string.IsNullOrWhiteSpace(dto.SsegundoApellido) ? null : dto.SsegundoApellido.Trim();
        entity.RolId = dto.RolId;
        entity.SalaId = dto.SalaId;
        entity.Benabled = dto.Benabled;
        entity.NusuarioActualizacion = 1;
        entity.DfechaActualizacion = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        await _db.Entry(entity).Reference(e => e.Rol).LoadAsync();
        await _db.Entry(entity).Reference(e => e.Sala).LoadAsync();
        return MapToDto(entity);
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

