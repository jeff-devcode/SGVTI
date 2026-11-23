using System.Runtime.CompilerServices;
using Microsoft.AspNetCore.SignalR;

namespace SGVTI.WebApi.Realtime;

public sealed class TurnosHub : Hub
{
    public const string GrupoPantalla = "pantalla";
    public const string GrupoOperadores = "operadores";

    public static string GrupoSala(int SalaId) => $"sala: {SalaId}";

    public override async Task OnConnectedAsync()
    {
        // La pantalla pública recibe solo TurnoPublicoDto (sin datos sensibles extra).
        await Groups.AddToGroupAsync(Context.ConnectionId, GrupoPantalla);

        if(Context.User?.Identity?.IsAuthenticated == true)
        {
            var requierePreguntas = 
                Context.User.FindFirst("requiere_preguntas_seg")?.Value == "true";

            if (!requierePreguntas)
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, GrupoOperadores);

                var salaId = Context.User.FindFirst("sala_id")?.Value;
                if(int.TryParse(salaId, out var id) && id > 0)
                {
                    await Groups.AddToGroupAsync(Context.ConnectionId, GrupoSala(id));
                }
            }
        }

        await base.OnConnectedAsync();
    }
}
