namespace SGVTI.Core.Enums;

/// <summary>
/// Catálogo de estados controlados para el flujo de atención del turno.
/// </summary>
public enum EstadoTurno
{
    /// <summary>Registrado en recepción y pendiente de llamado en sala.</summary>
    EnEspera = 1,

    /// <summary>El funcionario de sala realizó la convocatoria pública.</summary>
    Llamado = 2,

    /// <summary>El ciudadano acudió y se encuentra en proceso de atención.</summary>
    EnAtencion = 3,

    /// <summary>La atención fue culminada exitosamente.</summary>
    Atendido = 4,

    /// <summary>El ciudadano no se presentó al llamado del funcionario.</summary>
    NoPresentado = 5,

    /// <summary>El turno fue anulado o cancelado.</summary>
    Cancelado = 6,

    /// <summary>El turno fue reasignado/transferido a otra sala de atención.</summary>
    Transferido = 7
}

