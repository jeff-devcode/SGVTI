using SGVTI.Domain.Abstractions;
using SGVTI.Domain.Common;

namespace SGVTI.Application.UseCases.Funcionarios;

/// <summary>
/// Resuelve el alias de un funcionario aplicando las reglas de creación y edición:
/// - Alias omitido: conserva el actual, salvo que el funcionario no tenga alias
///   o que haya cambiado de sala.
/// - Alias vacío: se regenera según la sala.
/// - Alias con texto: se valida y debe ser único a nivel global.
/// </summary>
public static class AliasFuncionarioResolver
{
    public static async Task<string> ResolverAsync(
        IFuncionarioRepository repository,
        int salaId,
        string? aliasSolicitado,
        string? aliasActual = null,
        bool salaCambio = false,
        int? excluirFuncionarioId = null,
        string? prefijoRol = null,
        bool rolCambio = false,
        CancellationToken cancellationToken = default)
    {
        var solicitado = aliasSolicitado?.Trim();
        var actual = aliasActual?.Trim();

        // Si cambió el rol y no se escribió un alias nuevo distinto del actual,
        // se regenera usando el prefijo del nuevo rol (Admin, Monitor, Receptor, etc.).
        if (rolCambio &&
            (string.IsNullOrWhiteSpace(solicitado) ||
             (!string.IsNullOrWhiteSpace(actual) &&
              string.Equals(solicitado, actual, StringComparison.OrdinalIgnoreCase))))
        {
            return await GenerarAsync(repository, salaId, excluirFuncionarioId, prefijoRol, cancellationToken);
        }

        // Sin alias en el DTO: conservar el actual, salvo que no exista o haya cambiado la sala.
        if (solicitado is null)
        {
            if (string.IsNullOrWhiteSpace(actual) || salaCambio)
            {
                return await GenerarAsync(repository, salaId, excluirFuncionarioId, prefijoRol, cancellationToken);
            }

            return actual;
        }

        // Alias vacío: regenerar según la sala o el rol.
        if (solicitado.Length == 0)
        {
            return await GenerarAsync(repository, salaId, excluirFuncionarioId, prefijoRol, cancellationToken);
        }

        // Si cambió la sala y el formulario sigue enviando el alias anterior,
        // se interpreta que no fue editado manualmente y se regenera.
        if (salaCambio &&
            !string.IsNullOrWhiteSpace(actual) &&
            string.Equals(solicitado, actual, StringComparison.OrdinalIgnoreCase))
        {
            return await GenerarAsync(repository, salaId, excluirFuncionarioId, prefijoRol, cancellationToken);
        }

        // Si el alias enviado es el mismo que ya tiene el funcionario y no cambió
        // de sala, se conserva sin revalidar. Así no se bloquean las ediciones
        // por posibles duplicados históricos en la base de datos.
        if (!salaCambio &&
            !string.IsNullOrWhiteSpace(actual) &&
            string.Equals(solicitado, actual, StringComparison.OrdinalIgnoreCase))
        {
            return actual;
        }

        if (solicitado.Length > AliasFuncionario.LongitudMaxima)
        {
            throw new ReglaNegocioException(
                $"El alias no puede superar {AliasFuncionario.LongitudMaxima} caracteres.",
                TipoErrorNegocio.Validacion);
        }

        if (solicitado.Any(char.IsWhiteSpace))
        {
            throw new ReglaNegocioException(
                "El alias no puede contener espacios.",
                TipoErrorNegocio.Validacion);
        }

        if (!solicitado.All(caracter => char.IsLetterOrDigit(caracter) || caracter is '.' or '_' or '-'))
        {
            throw new ReglaNegocioException(
                "El alias solo puede contener letras, números, punto, guion o guion bajo.",
                TipoErrorNegocio.Validacion);
        }

        // Evita alias puramente numéricos: el campo de login usa los números
        // para resolver la cédula de identidad.
        if (!solicitado.Any(char.IsLetter))
        {
            throw new ReglaNegocioException(
                "El alias debe contener al menos una letra.",
                TipoErrorNegocio.Validacion);
        }

        if (await repository.ExistsAliasAsync(solicitado, excluirFuncionarioId, cancellationToken))
        {
            throw new ReglaNegocioException(
                $"El alias '{solicitado}' ya está en uso por otro funcionario.",
                TipoErrorNegocio.Conflicto);
        }

        return solicitado;
    }

    private static async Task<string> GenerarAsync(
        IFuncionarioRepository repository,
        int salaId,
        int? excluirFuncionarioId,
        string? prefijoRol,
        CancellationToken cancellationToken)
    {
        var candidato = string.IsNullOrWhiteSpace(prefijoRol)
            ? await repository.GetSiguienteAliasAsync(salaId, cancellationToken)
            : await repository.GetSiguienteAliasPorPrefijoAsync(prefijoRol.Trim(), cancellationToken);

        // Salvaguarda ante colisiones por concurrencia o datos históricos.
        for (var intento = 0; intento < 100; intento++)
        {
            if (!await repository.ExistsAliasAsync(candidato, excluirFuncionarioId, cancellationToken))
            {
                return candidato;
            }

            candidato = AliasFuncionario.Incrementar(candidato);
        }

        throw new ReglaNegocioException(
            "No se pudo generar un alias único. Intente nuevamente.",
            TipoErrorNegocio.Conflicto);
    }
}
