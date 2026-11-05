using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;
using SGVTI.Data;
using SGVTI.DTOs.Postgres;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Services.Postgres.Interfaces;

namespace SGVTI.Services.Postgres.Implementations;

public class FuncionarioPgService : IFuncionarioPgService
{
    private readonly SgvtiPostgresDbContext _db;

    public FuncionarioPgService(SgvtiPostgresDbContext db)
    {
        _db = db;
    }

    public async Task<IEnumerable<PgFuncionarioResponseDto>> GetAllAsync(bool soloActivos = true)
    {
        var query = _db.Funcionarios.AsNoTracking().Include(f => f.Rol).Include(f => f.Sala);
        IQueryable<Funcionario> filtrado = soloActivos ? query.Where(f => f.Benabled) : query;

        return await filtrado.OrderBy(f => f.SprimerApellido).Select(f => MapToDto(f)).ToListAsync();
    }

    public async Task<PgFuncionarioResponseDto?> GetByIdAsync(int id)
    {
        var entity = await _db.Funcionarios.AsNoTracking()
            .Include(f => f.Rol).Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.IdFuncionario == id);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<PgFuncionarioResponseDto?> GetByCedulaAsync(string nacionalidad, int cedula)
    {
        var entity = await _db.Funcionarios.AsNoTracking()
            .Include(f => f.Rol).Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.Snacionalidad == nacionalidad && f.NcedulaIdent == cedula);
        return entity is null ? null : MapToDto(entity);
    }

    public async Task<PgFuncionarioResponseDto> CreateAsync(PgFuncionarioCreateDto dto)
    {
        var entity = new Funcionario
        {
            Snacionalidad = dto.Snacionalidad,
            NcedulaIdent = dto.NcedulaIdent,
            SprimerNombre = dto.SprimerNombre,
            SsegundoNombre = dto.SsegundoNombre,
            SprimerApellido = dto.SprimerApellido,
            SsegundoApellido = dto.SsegundoApellido,
            SpasswordHash = HashPassword(dto.SpasswordHash),
            RolId = dto.RolId,
            SalaId = dto.SalaId,
            Benabled = true,
            NusuarioCreacion = 1,
            DfechaCreacion = DateTime.UtcNow
        };
        _db.Funcionarios.Add(entity);
        await _db.SaveChangesAsync();

        await _db.Entry(entity).Reference(e => e.Rol).LoadAsync();
        await _db.Entry(entity).Reference(e => e.Sala).LoadAsync();
        return MapToDto(entity);
    }

    public async Task<PgFuncionarioResponseDto?> UpdateAsync(int id, PgFuncionarioUpdateDto dto)
    {
        var entity = await _db.Funcionarios.Include(f => f.Rol).Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.IdFuncionario == id);
        if (entity is null) return null;

        entity.SprimerNombre = dto.SprimerNombre;
        entity.SsegundoNombre = dto.SsegundoNombre;
        entity.SprimerApellido = dto.SprimerApellido;
        entity.SsegundoApellido = dto.SsegundoApellido;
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

    public async Task<PgFuncionarioResponseDto?> LoginAsync(PgLoginDto dto)
    {
        var nac = dto.Snacionalidad.Trim().ToUpper();
        var funcionario = await _db.Funcionarios
            .Include(f => f.Rol)
            .Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.Snacionalidad == nac && f.NcedulaIdent == dto.NcedulaIdent && f.Benabled);

        if (funcionario == null)
            return null;

        if (!VerificarPassword(dto.Password, funcionario.SpasswordHash))
            return null;

        return MapToDto(funcionario);
    }

    private static bool VerificarPassword(string passwordIngresada, string storedHash)
    {
        if (string.IsNullOrEmpty(passwordIngresada) || string.IsNullOrEmpty(storedHash))
            return false;

        // 1. Comparación directa (texto plano si no está hasheada)
        if (passwordIngresada == storedHash)
            return true;

        // 2. Hash SHA256 (hex lowercase o uppercase)
        using var sha256 = SHA256.Create();
        var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(passwordIngresada));
        var hexLower = Convert.ToHexString(bytes).ToLowerInvariant();
        var hexUpper = Convert.ToHexString(bytes);

        if (storedHash.Equals(hexLower, StringComparison.OrdinalIgnoreCase) ||
            storedHash.Equals(hexUpper, StringComparison.OrdinalIgnoreCase))
            return true;

        return false;
    }

    private static string HashPassword(string rawPassword)
    {
        if (string.IsNullOrWhiteSpace(rawPassword)) return string.Empty;
        using var sha256 = SHA256.Create();
        var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(rawPassword));
        return Convert.ToHexString(bytes).ToLowerInvariant();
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
