import { Component, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CheckboxModule } from 'primeng/checkbox';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { AuthService, ROL_IDS } from '@/core/auth/auth.service';
import { LoginDto, AuthResponseDto, UsuarioRecordado } from '@/core/models/auth.model';
import { getApiErrorMessage } from '@/core/http/error.util';
import { RecuperarContrasenaDialogComponent } from './recuperar-contrasena-dialog/recuperar-contrasena-dialog.component';

type ConstructorCredencialPassword = new (datos: {
    id: string;
    password: string;
    name?: string;
}) => Credential;

@Component({
    selector: 'app-sgvti-login',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterModule,
        ButtonModule,
        InputTextModule,
        PasswordModule,
        CheckboxModule,
        ToastModule,
        RecuperarContrasenaDialogComponent
    ],
    templateUrl: './login.component.html'
})
export class SgvtiLoginComponent implements OnInit {
    snacionalidad: string = 'V';
    ncedulaIdentStr: string = '';
    usuarioAlias: string = '';
    password: string = '';
    checked: boolean = false;
    recordarAccesoEnEsteEquipo: boolean = false;
    respuestaInicioPendiente: AuthResponseDto | null = null;
    readonly esEscritorio = typeof window !== 'undefined' && !!window.sgvtiDesktop?.esEscritorio;
    cargando: boolean = false;
    mensajeError: string | null = null;
    modalRecuperacionVisible: boolean = false;

    private aliasRecordado: string | null = null;
    private cedulaRecordada: string | null = null;
    private reintentoConCedula = false;

    constructor(
        private router: Router,
        private route: ActivatedRoute,
        private authService: AuthService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        const usuarioRecordado = this.authService.rememberedUser();
        if (usuarioRecordado) {
            this.snacionalidad = usuarioRecordado.snacionalidad;
            this.aliasRecordado = usuarioRecordado.saliasFuncionario?.trim() || null;
            this.cedulaRecordada = Number.isFinite(usuarioRecordado.ncedulaIdent) && usuarioRecordado.ncedulaIdent > 0
                ? String(usuarioRecordado.ncedulaIdent)
                : null;
            // El usuario recordado se muestra siempre por alias; la cédula queda
            // como respaldo para cuando el alias haya cambiado.
            this.usuarioAlias = this.aliasRecordado || this.cedulaRecordada || '';
            this.ncedulaIdentStr = this.cedulaRecordada || '';
            this.checked = true;
        }

        void this.cargarAccesoRecordado();

        if (this.route.snapshot.queryParamMap.get('seguridadConfigurada') === 'true') {
            this.messageService.add({
                severity: 'success',
                summary: 'Configuración completada',
                detail: 'Sus preguntas de seguridad fueron registradas. Inicie sesión nuevamente para habilitar el acceso al sistema.'
            });
        }
    }

    abrirRecuperacion(): void {
        this.mensajeError = null;
        this.modalRecuperacionVisible = true;
    }

    onPasswordRestablecida(usuario: UsuarioRecordado): void {
        this.snacionalidad = usuario.snacionalidad;
        this.aliasRecordado = usuario.saliasFuncionario?.trim() || null;
        this.cedulaRecordada = Number.isFinite(usuario.ncedulaIdent) && usuario.ncedulaIdent > 0
            ? String(usuario.ncedulaIdent)
            : null;
        this.usuarioAlias = this.aliasRecordado || this.cedulaRecordada || '';
        this.ncedulaIdentStr = this.cedulaRecordada || '';
        this.password = '';
        this.recordarAccesoEnEsteEquipo = false;
        if (this.esEscritorio) {
            void this.eliminarAccesoRecordado().catch(error => {
                console.error('No se pudieron eliminar las credenciales guardadas después del cambio de contraseña:', error);
                this.mensajeError = 'La contraseña cambió, pero no se pudieron borrar las credenciales anteriores de este equipo.';
            });
        }
    }

    private async cargarAccesoRecordado(): Promise<void> {
        const escritorio = window.sgvtiDesktop;
        if (!escritorio) return;

        try {
            const credenciales = await escritorio.leerAccesoRecordado();
            if (!credenciales) return;

            this.snacionalidad = credenciales.snacionalidad;
            this.aliasRecordado = credenciales.saliasFuncionario?.trim() || null;
            this.cedulaRecordada = Number.isFinite(credenciales.ncedulaIdent) && credenciales.ncedulaIdent > 0
                ? String(credenciales.ncedulaIdent)
                : null;
            // Se muestra el alias; la cédula se conserva para reintentar el login
            // si el alias cambió por una reasignación de sala o rol.
            this.usuarioAlias = this.aliasRecordado || this.cedulaRecordada || '';
            this.ncedulaIdentStr = this.cedulaRecordada || '';
            this.password = credenciales.password;
            this.recordarAccesoEnEsteEquipo = true;
        } catch (error) {
            console.error('No se pudieron recuperar las credenciales protegidas:', error);
            this.mensajeError = 'No se pudieron recuperar las credenciales guardadas. Ingréselas manualmente.';
        }
    }

    onCedulaInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const limpio = input.value.replace(/\D/g, '').slice(0, 9);
        input.value = limpio;
        this.ncedulaIdentStr = limpio;
    }

    onLogin(): void {
        this.mensajeError = null;
        this.respuestaInicioPendiente = null;
        this.reintentoConCedula = false;
        const alias = (this.usuarioAlias || '').trim();
        const cedulaNum = parseInt((this.ncedulaIdentStr || '').replace(/\D/g, ''), 10);

        if (!alias && !cedulaNum) {
            this.mensajeError = 'Debe ingresar un usuario (alias) o un número de documento válido.';
            return;
        }

        if (!this.password) {
            this.mensajeError = 'Debe ingresar su contraseña.';
            return;
        }

        const dto: LoginDto = {
            password: this.password,
            esEscritorio: this.esEscritorio
        };
        const aliasEsCedula = /^\d+$/.test(alias);

        if (aliasEsCedula && Number(alias) <= 0) {
            this.mensajeError = 'Ingrese un usuario o un número de documento válido.';
            return;
        }

        if (aliasEsCedula) {
            // El campo "Usuario" también acepta el número de documento.
            dto.ncedulaIdent = Number(alias);
            dto.snacionalidad = this.snacionalidad;
        } else if (alias) {
            dto.saliasFuncionario = alias;
        } else if (cedulaNum) {
            dto.ncedulaIdent = cedulaNum;
            dto.snacionalidad = this.snacionalidad;
        }

        this.cargando = true;
        this.authService.login(dto).subscribe({
            next: res => void this.completarInicio(dto, res),
            error: err => this.procesarErrorLogin(dto, err)
        });
    }

    /**
     * Si el alias recordado ya no existe (por cambio de sala o rol), se reintenta
     * una sola vez con la cédula guardada, sin mostrar dos veces el error.
     */
    private procesarErrorLogin(dto: LoginDto, err: unknown): void {
        const errorHttp = err instanceof HttpErrorResponse ? err : null;

        if (this.puedeReintentarConCedula(dto, errorHttp)) {
            const cedula = this.cedulaRecordada!;
            const dtoCedula: LoginDto = {
                password: dto.password,
                ncedulaIdent: Number(cedula),
                snacionalidad: this.snacionalidad,
                esEscritorio: dto.esEscritorio
            };

            this.reintentoConCedula = true;
            this.usuarioAlias = cedula;
            this.ncedulaIdentStr = cedula;
            this.cargando = true;
            this.authService.login(dtoCedula).subscribe({
                next: res => void this.completarInicio(dtoCedula, res),
                error: errCedula => this.mostrarErrorLogin(errCedula)
            });
            return;
        }

        this.mostrarErrorLogin(err);
    }

    private puedeReintentarConCedula(dto: LoginDto, error: HttpErrorResponse | null): boolean {
        if (this.reintentoConCedula || !this.cedulaRecordada) return false;
        if (!error || error.status !== 401) return false;
        if (!dto.saliasFuncionario) return false;

        const aliasUsado = dto.saliasFuncionario.trim().toLowerCase();
        const aliasGuardado = (this.aliasRecordado || '').trim().toLowerCase();
        return !!aliasGuardado && aliasUsado === aliasGuardado;
    }

    private mostrarErrorLogin(err: unknown): void {
        this.cargando = false;
        this.mensajeError = getApiErrorMessage(err, 'Usuario o contraseña inválida.');

        if (this.esEscritorio && this.recordarAccesoEnEsteEquipo &&
            err instanceof HttpErrorResponse && [400, 401].includes(err.status)) {
            this.recordarAccesoEnEsteEquipo = false;
            this.password = '';
            void this.eliminarAccesoRecordado().catch(error => {
                console.error('No se pudieron borrar las credenciales rechazadas por el servidor:', error);
                this.mensajeError += ' Tampoco se pudieron borrar las credenciales guardadas; vuelva a intentarlo o contacte al administrador.';
            });
        }
    }

    private async completarInicio(dto: LoginDto, res: AuthResponseDto): Promise<void> {
        const escritorio = window.sgvtiDesktop;
        // Todos los roles pueden recordar el acceso en este equipo. Solo se evita
        // guardar la contraseña temporal asignada por el administrador.
        const puedeRecordarAcceso = !!escritorio &&
            this.recordarAccesoEnEsteEquipo &&
            dto.password !== AuthService.DEFAULT_RESET_PASSWORD;
        const recordarUsuario = escritorio ? puedeRecordarAcceso : this.checked;
        const nacionalidad = res.funcionario?.snacionalidad || this.snacionalidad || 'V';
        const cedulaRecordada = res.funcionario?.ncedulaIdent ?? dto.ncedulaIdent ?? 0;
        const aliasRecordado = res.funcionario?.saliasFuncionario || dto.saliasFuncionario;

        if (aliasRecordado) {
            // Mantiene visible el alias aunque el login se haya resuelto por cédula.
            this.usuarioAlias = aliasRecordado;
            this.ncedulaIdentStr = String(cedulaRecordada || '');
        }

        if (recordarUsuario) {
            this.authService.recordarUsuario({
                ...dto,
                snacionalidad: nacionalidad,
                ncedulaIdent: cedulaRecordada,
                saliasFuncionario: aliasRecordado
            });
        } else {
            this.authService.olvidarUsuario();
        }

        if (!escritorio) {
            // No se espera: el guardado del navegador no debe retrasar el login.
            void this.guardarCredencialNavegador(dto);
        }

        if (escritorio) {
            try {
                if (puedeRecordarAcceso) {
                    await escritorio.guardarAccesoRecordado({
                        snacionalidad: nacionalidad,
                        ncedulaIdent: cedulaRecordada,
                        saliasFuncionario: aliasRecordado || '',
                        password: dto.password
                    });
                } else {
                    await escritorio.eliminarAccesoRecordado();
                }
            } catch (error) {
                console.error('No se pudieron actualizar las credenciales protegidas:', error);
                this.cargando = false;
                this.respuestaInicioPendiente = res;
                this.mensajeError = 'El inicio de sesión fue válido, pero no se pudo guardar o borrar el acceso de este equipo. Puede continuar sin recordarlo.';
                return;
            }
        }

        this.cargando = false;
        this.navegarSegunRol(res);
    }

    async continuarSinRecordar(): Promise<void> {
        const respuesta = this.respuestaInicioPendiente;
        const escritorio = window.sgvtiDesktop;
        if (!respuesta || !escritorio) return;

        try {
            await escritorio.eliminarAccesoRecordado();
        } catch (error) {
            console.error('No se pudieron borrar las credenciales guardadas:', error);
            this.mensajeError = 'No se pudieron borrar las credenciales guardadas. Vuelva a intentarlo antes de continuar.';
            return;
        }

        this.authService.olvidarUsuario();
        this.recordarAccesoEnEsteEquipo = false;
        this.respuestaInicioPendiente = null;
        this.navegarSegunRol(respuesta);
    }

    private eliminarAccesoRecordado(): Promise<void> {
        return window.sgvtiDesktop?.eliminarAccesoRecordado() ?? Promise.resolve();
    }

    /**
     * Pide al gestor de contraseñas del navegador que guarde las credenciales.
     * Solo está disponible en contextos seguros (HTTPS o localhost); en HTTP
     * se omite silenciosamente y el navegador decide si ofrece guardarlas.
     */
    private async guardarCredencialNavegador(dto: LoginDto): Promise<void> {
        if (this.esEscritorio || !this.checked) return;
        if (typeof window === 'undefined' || !window.isSecureContext) return;

        const contenedor = navigator.credentials;
        const Constructor = (window as unknown as {
            PasswordCredential?: ConstructorCredencialPassword;
        }).PasswordCredential;
        const id = (this.usuarioAlias || '').trim();

        if (!contenedor?.store || !Constructor || !id) return;

        try {
            await contenedor.store(
                new Constructor({
                    id,
                    password: dto.password,
                    name: id
                })
            );
        } catch (error) {
            // Si el navegador rechaza el guardado, el login continúa normalmente.
            console.warn('El navegador no pudo guardar la contraseña automáticamente:', error);
        }
    }

    private navegarSegunRol(res: AuthResponseDto): void {
        const rolId = res.funcionario?.rolId;
        const esFuncionario = rolId === ROL_IDS.funcionario;
        const esMonitor = rolId === ROL_IDS.monitor;
        const esReceptor = rolId === ROL_IDS.receptor;

        this.messageService.add({
            severity: 'success',
            summary: 'Bienvenido',
            detail: res.mensaje || 'Autenticación exitosa'
        });
        this.router.navigate([
            esMonitor
                ? '/sgvti/turnos'
                : esFuncionario || (this.esEscritorio && this.authService.isFuncionario())
                    ? '/sgvti/solicitudes'
                    : esReceptor
                        ? '/sgvti/solicitudes/nueva'
                        : '/sgvti/dashboard'
        ]);
    }
}
