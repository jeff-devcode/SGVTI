using System;
using System.Globalization;
using System.Text;

namespace SGVTI.Domain.Common;

/// <summary>
/// Prefijos de dos letras para el código de turno de cada sala.
/// El diccionario es la fuente de verdad; si aparece una sala nueva,
/// se deriva un prefijo automáticamente como respaldo.
/// </summary>
public static class SalaPrefijos
{
    private static readonly Dictionary<string, string> Prefijos = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Procuraduría"] = "PR",
        ["Fuero"] = "FU",
        ["Sanciones"] = "SA",
        ["Supervisión"] = "SU",
        ["Inamovilidad"] = "IN",
        ["Derecho Colectivo"] = "DC",
        ["Reclamo"] = "RE",
        ["Despacho del Inspector"] = "DI",
        ["Unidad de Trámite y Archivo"] = "UT"
    };

    private static readonly HashSet<string> PalabrasIgnoradas = new(StringComparer.OrdinalIgnoreCase)
    {
        "DE", "DEL", "LA", "EL", "LOS", "LAS", "Y", "E", "PARA", "POR"
    };

    public static string Obtener(string? nombreSala)
    {
        if(string.IsNullOrWhiteSpace(nombreSala))
            return "XX";

        var normalizado = Normalizar(nombreSala);

        foreach (var par in Prefijos)
        {
            if(Normalizar(par.Key) == normalizado)
                return par.Value;
        }

        return Derivar(normalizado);
    }

    private static string Derivar(string nombreNormalizado)
    {
        var palabras = nombreNormalizado
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(p => !PalabrasIgnoradas.Contains(p))
            .ToArray();

        if(palabras.Length == 0)
            return "XX";
        
        var prefijo = palabras.Length >= 2
            ? string.Concat(palabras.Take(2).Select(p => p[0]))
            : palabras[0][..Math.Min(2, palabras[0].Length)];

        return prefijo.PadRight(2, 'X')[..2];
    }

    private static string Normalizar(string texto)
    {
        var descompuesto = texto.Trim().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(descompuesto.Length);

        foreach (var c in descompuesto)
        {
            if(CharUnicodeInfo.GetUnicodeCategory(c) == UnicodeCategory.NonSpacingMark)
                continue;

            builder.Append(char.ToUpperInvariant(c));
        }

        return string.Join(' ', builder.ToString()
            .Split(' ', StringSplitOptions.RemoveEmptyEntries));
    }
}
