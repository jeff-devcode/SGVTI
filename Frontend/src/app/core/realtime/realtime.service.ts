import { Injectable, NgZone, OnDestroy, effect, signal } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState, IRetryPolicy, LogLevel, RetryContext } from '@microsoft/signalr';
import { Observable, Subject } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { PgTurnoPublicoDto, PgTurnoResponseDto } from '../models/turno.model';

export type EstadoConexion = 'Desconectado' | 'Conectando' | 'Conectado' | 'Reconectando';

/** Reintento exponencial sin límite, tope de 30 s. */
class ReintentoInfinito implements IRetryPolicy {
    nextRetryDelayInMilliseconds(contexto: RetryContext): number {
        return Math.min(30_000, 1_000 * Math.pow(2, contexto.previousRetryCount));
    }
}

@Injectable({ providedIn: 'root' })
export class RealtimeService implements OnDestroy {
    private conexion?: HubConnection;
    private iniciando = false;
    private detenidoManualmente = false;
    private reintento?: ReturnType<typeof setTimeout>;

    private readonly _pantallaActualizada = new Subject<PgTurnoPublicoDto>();
    private readonly _turnoCreado = new Subject<PgTurnoResponseDto>();
    private readonly _turnoActualizado = new Subject<PgTurnoResponseDto>();
    private readonly _reconectado = new Subject<void>();

    /** Estado observable para mostrar en pantalla si el hub está conectado. */
    readonly estado = signal<EstadoConexion>('Desconectado');

    readonly pantallaActualizada$: Observable<PgTurnoPublicoDto> = this._pantallaActualizada.asObservable();
    readonly turnoCreado$: Observable<PgTurnoResponseDto> = this._turnoCreado.asObservable();
    readonly turnoActualizado$: Observable<PgTurnoResponseDto> = this._turnoActualizado.asObservable();
    readonly reconectado$: Observable<void> = this._reconectado.asObservable();

    constructor(
        private auth: AuthService,
        private zone: NgZone
    ) {
        // Si se cierra sesión, corta la conexión para no dejar el canal de staff abierto.
        effect(() => {
            const token = this.auth.token();

            if (!token && this.conexion) {
                void this.desconectar();
            }
        });
    }

    get conectado(): boolean {
        return this.conexion?.state === HubConnectionState.Connected;
    }

    async conectar(): Promise<void> {
        if (this.iniciando) return;

        if (this.conexion && (this.conexion.state === HubConnectionState.Connected || this.conexion.state === HubConnectionState.Connecting || this.conexion.state === HubConnectionState.Reconnecting)) {
            return;
        }

        this.iniciando = true;
        this.detenidoManualmente = false;
        this.estado.set('Conectando');

        const conexion = this.conexion ?? this.construir();
        this.conexion = conexion;

        try {
            await conexion.start();
            this.estado.set('Conectado');
            console.info('[SignalR] Conectado al hub de turnos');
        } catch (error) {
            this.estado.set('Desconectado');
            console.error('[SignalR] No se pudo conectar', error);
            this.programarReintento();
        } finally {
            this.iniciando = false;
        }
    }

    async desconectar(): Promise<void> {
        this.detenidoManualmente = true;
        this.estado.set('Desconectado');

        if (this.reintento) {
            clearTimeout(this.reintento);
            this.reintento = undefined;
        }

        const conexion = this.conexion;
        this.conexion = undefined;

        if (conexion) {
            await conexion.stop();
        }
    }

    ngOnDestroy(): void {
        void this.desconectar();
    }

    private construir(): HubConnection {
        const conexion = new HubConnectionBuilder()
            .withUrl(`${environment.apiUrl}/hubs/turnos`, {
                accessTokenFactory: () => this.auth.token() ?? '',
                // El backend usa CORS AllowAnyOrigin: no se pueden enviar credenciales.
                withCredentials: false
            })
            .withAutomaticReconnect(new ReintentoInfinito())
            .configureLogging(LogLevel.Warning)
            .build();

        conexion.on('pantalla:actualizada', (turno: PgTurnoPublicoDto) => this.zone.run(() => this._pantallaActualizada.next(turno)));

        conexion.on('turno:creado', (turno: PgTurnoResponseDto) => this.zone.run(() => this._turnoCreado.next(turno)));

        conexion.on('turno:actualizado', (turno: PgTurnoResponseDto) => this.zone.run(() => this._turnoActualizado.next(turno)));

        conexion.onreconnecting(() => {
            this.estado.set('Reconectando');
        });

        conexion.onreconnected(() => {
            this.estado.set('Conectado');
            console.info('[SignalR] Reconectado');
            this.zone.run(() => this._reconectado.next());
        });

        conexion.onclose(() => {
            this.estado.set('Desconectado');

            if (!this.detenidoManualmente) {
                this.programarReintento();
            }
        });

        return conexion;
    }

    private programarReintento(): void {
        if (this.detenidoManualmente || this.reintento) return;

        this.reintento = setTimeout(async () => {
            this.reintento = undefined;
            await this.conectar();
        }, 5_000);
    }
}
