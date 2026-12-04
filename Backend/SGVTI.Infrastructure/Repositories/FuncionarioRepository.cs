using Microsoft.EntityFrameworkCore;
using SGVTI.Infrastructure.Persistence;
using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Entities;

namespace SGVTI.Infrastructure.Repositories;

/// <summary>
/// Implementación de IFuncionarioRepository usando EF Core
/// </summary>
public class FuncionarioRepository : Repository<Funcionario, int>, IFuncionarioRepository
{
    public FuncionarioRepository(ApplicationDbContext context) : base(context)
    {
    }

    public async Task<IEnumerable<Funcionario>> GetAllWithDetailsAsync(bool soloActivos = true, CancellationToken cancellationToken = default)
    {
        var query = _dbSet.AsNoTracking()
            .Include(f => f.Rol)
            .Include(f => f.Sala);

        IQueryable<Funcionario> filtrado = soloActivos ? query.Where(f => f.Benabled) : query;
        return await filtrado.OrderBy(f => f.SprimerApellido).ToListAsync(cancellationToken);
    }

    public async Task<Funcionario?> GetByIdWithDetailsAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _dbSet.AsNoTracking()
            .Include(f => f.Rol)
            .Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.IdFuncionario == id, cancellationToken);
    }

    public async Task<Funcionario?> GetByCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default)
    {
        var nac = nacionalidad.Trim().ToUpper();
        return await _dbSet.AsNoTracking()
            .Include(f => f.Rol)
            .Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.Snacionalidad == nac && f.NcedulaIdent == cedula, cancellationToken);
    }

    public async Task<IReadOnlyList<Funcionario>> GetByCedulaAsync(int cedula, CancellationToken cancellationToken = default)
    {
        return await _dbSet.AsNoTracking()
            .Include(f => f.Rol)
            .Include(f => f.Sala)
            .Where(f => f.NcedulaIdent == cedula)
            .OrderBy(f => f.Snacionalidad)
            .ThenBy(f => f.IdFuncionario)
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> ExistsCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default)
    {
        var nac = nacionalidad.Trim().ToUpper();
        return await _dbSet.AnyAsync(f => f.Snacionalidad == nac && f.NcedulaIdent == cedula, cancellationToken);
    }

    public async Task<Funcionario?> GetByAliasAsync(string alias, CancellationToken cancellationToken = default)
    {
        var aliasNormalizado = (alias ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(aliasNormalizado))
        {
            return null;
        }

        return await _dbSet.AsNoTracking()
            .Include(f => f.Rol)
            .Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.SaliasFuncionario != null && f.SaliasFuncionario.Trim().ToLower() == aliasNormalizado.ToLower(), cancellationToken);
    }

    public async Task<string> GetSiguienteAliasAsync(int salaId, CancellationToken cancellationToken = default)
    {
        var sala = await _context.Set<Sala>().AsNoTracking()
            .FirstOrDefaultAsync(s => s.IdSala == salaId, cancellationToken);

        var funcionarios = await _dbSet.AsNoTracking()
            .Where(f => f.SalaId == salaId && !string.IsNullOrWhiteSpace(f.SaliasFuncionario))
            .ToListAsync(cancellationToken);

        string? prefijo = sala?.Snombre?.Trim();
        int maxNumero = 0;

        foreach (var f in funcionarios)
        {
            var alias = (f.SaliasFuncionario ?? string.Empty).Trim();
            var indiceFinal = alias.Length - 1;
            while (indiceFinal >= 0 && char.IsDigit(alias[indiceFinal])) indiceFinal--;

            var digitos = indiceFinal + 1 < alias.Length ? alias[(indiceFinal + 1)..] : string.Empty;
            if (int.TryParse(digitos, out var numero) && numero > maxNumero)
            {
                maxNumero = numero;
                prefijo = alias[..(indiceFinal + 1)];
            }
        }

        return $"{prefijo ?? string.Empty}{(maxNumero + 1):D3}";
    }
}
