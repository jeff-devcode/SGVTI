using System.Globalization;
using System.Text;

namespace SGVTI.Domain.Common;

/// <summary>
/// Reglas puras de formato para los alias de funcionarios.
/// El alias se compone del prefijo de la sala más un consecutivo de tres dígitos.
/// </summary>
public static class AliasFuncionario
{
    public const int LongitudMaxima = 50;

    // Deja espacio para el consecutivo sin superar la longitud máxima del alias.
    private const int LongitudMaximaPrefijo = 40;

    /// <summary>
    /// Obtiene el prefijo del alias a partir del nombre de la sala.
    /// Usa la primera palabra, sin acentos ni símbolos, con la inicial en mayúscula.
    /// Ej: "Fuero Principal" -> "Fuero".
    /// </summary>
    public static string ObtenerPrefijo(string? nombreSala)
    {
        var limpio = QuitarDiacriticos((nombreSala ?? string.Empty).Trim());
        if (string.IsNullOrWhiteSpace(limpio))
        {
            return "Sala";
        }

        var primeraPalabra = limpio
            .Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)
            .FirstOrDefault() ?? "Sala";

        var caracteres = new StringBuilder(primeraPalabra.Length);
        foreach (var caracter in primeraPalabra)
        {
            if (char.IsLetterOrDigit(caracter))
            {
                caracteres.Append(caracter);
            }
        }

        if (caracteres.Length == 0)
        {
            return "Sala";
        }

        var prefijo = caracteres.ToString();
        if (prefijo.Length > LongitudMaximaPrefijo)
        {
            prefijo = prefijo[..LongitudMaximaPrefijo];
        }

        return char.ToUpperInvariant(prefijo[0]) + prefijo[1..];
    }

    /// <summary>
    /// Construye un alias con el consecutivo en tres dígitos: "Fuero001".
    /// </summary>
    public static string GenerarCandidato(string prefijo, int numero)
    {
        return $"{prefijo}{numero:D3}";
    }

    /// <summary>
    /// Incrementa el consecutivo final de un alias. Si no tiene dígitos, agrega "001".
    /// </summary>
    public static string Incrementar(string alias)
    {
        var valor = (alias ?? string.Empty).Trim();
        if (valor.Length == 0)
        {
            return "Sala001";
        }

        var indiceFinal = valor.Length - 1;
        while (indiceFinal >= 0 && char.IsDigit(valor[indiceFinal]))
        {
            indiceFinal--;
        }

        if (indiceFinal == valor.Length - 1)
        {
            return valor + "001";
        }

        var prefijo = valor[..(indiceFinal + 1)];
        if (!int.TryParse(valor[(indiceFinal + 1)..], out var numero))
        {
            return valor + "001";
        }

        return GenerarCandidato(prefijo, numero + 1);
    }

    private static string QuitarDiacriticos(string valor)
    {
        var descompuesto = valor.Normalize(NormalizationForm.FormD);
        var resultado = new StringBuilder(descompuesto.Length);

        foreach (var caracter in descompuesto)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(caracter) != UnicodeCategory.NonSpacingMark)
            {
                resultado.Append(caracter);
            }
        }

        return resultado.ToString().Normalize(NormalizationForm.FormC);
    }
}
