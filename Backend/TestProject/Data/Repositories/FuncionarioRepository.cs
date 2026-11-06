using Microsoft.EntityFrameworkCore;
using SGVTI.Data.Persistence;
using SGVTI.Domain.Entities;

namespace SGVTI.Data.Repositories;

/// <summary>
/// Implementación del repositorio de funcionarios
/// </summary>
public class FuncionarioRepository : IFuncionarioRepository
{
    private readonly ApplicationDbContext _context;

    public FuncionarioRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<Funcionario?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        return await _context.Funcionarios
            .Include(f => f.Rol)
            .Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.IdFuncionario == id, cancellationToken);
    }

    public async Task<Funcionario?> GetByCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default)
    {
        var nac = nacionalidad.Trim().ToUpper();
        return await _context.Funcionarios
            .Include(f => f.Rol)
            .Include(f => f.Sala)
            .FirstOrDefaultAsync(f => f.Snacionalidad == nac && f.NcedulaIdent == cedula, cancellationToken);
    }

    public async Task<bool> ExistsCedulaAsync(string nacionalidad, int cedula, CancellationToken cancellationToken = default)
    {
        var nac = nacionalidad.Trim().ToUpper();
        return await _context.Funcionarios
            .AnyAsync(f => f.Snacionalidad == nac && f.NcedulaIdent == cedula, cancellationToken);
    }

    public async Task<Funcionario> AddAsync(Funcionario funcionario, CancellationToken cancellationToken = default)
    {
        await _context.Funcionarios.AddAsync(funcionario, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);

        await _context.Entry(funcionario).Reference(f => f.Rol).LoadAsync(cancellationToken);
        await _context.Entry(funcionario).Reference(f => f.Sala).LoadAsync(cancellationToken);

        return funcionario;
    }

    public async Task UpdateAsync(Funcionario funcionario, CancellationToken cancellationToken = default)
    {
        _context.Funcionarios.Update(funcionario);
        await _context.SaveChangesAsync(cancellationToken);
    }
}

