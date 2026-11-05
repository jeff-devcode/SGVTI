using Microsoft.EntityFrameworkCore;
using SGVTI.Core.Entities.Postgres;
using SGVTI.Data;
using SGVTI.Repositories.Postgres.Interfaces;

namespace SGVTI.Repositories.Postgres.Implementations;

/// <summary>
/// Implementación del repositorio de funcionarios contra PostgreSQL
/// </summary>
public class FuncionarioPgRepository : IFuncionarioPgRepository
{
    private readonly SgvtiPostgresDbContext _context;

    public FuncionarioPgRepository(SgvtiPostgresDbContext context)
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

        // Cargar navegaciones para respuesta completa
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

