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
            this.usuarioAlias = usuarioRecordado.saliasFuncionario || String(usuarioRecordado.ncedulaIdent || '');
            this.ncedulaIdentStr = String(usuarioRecordado.ncedulaIdent || '');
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
        this.usuarioAlias = usuario.saliasFuncionario || String(usuario.ncedulaIdent || '');
        this.ncedulaIdentStr = String(usuario.ncedulaIdent || '');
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
            // Si el equipo guardó el alias, se usa; si no, se usa la cédula como
            // respaldo (el backend también acepta la cédula en el campo usuario).
            this.usuarioAlias = credenciales.saliasFuncionario || String(credenciales.ncedulaIdent || '');
            this.ncedulaIdentStr = String(credenciales.ncedulaIdent || '');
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

        const dto: LoginDto = { password: this.password };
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
            error: err => {
                this.cargando = false;
                // Mostrar "detail" del ProblemDetails si existe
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
        });
    }

    private async completarInicio(dto: LoginDto, res: AuthResponseDto): Promise<void> {
        const escritorio = window.sgvtiDesktop;
        const puedeRecordarAcceso = !!escritorio &&
            this.recordarAccesoEnEsteEquipo &&
            res.funcionario?.rolId === ROL_IDS.funcionario &&
            dto.password !== AuthService.DEFAULT_RESET_PASSWORD;
        const recordarUsuario = escritorio ? puedeRecordarAcceso : this.checked;
        const nacionalidad = res.funcionario?.snacionalidad || this.snacionalidad || 'V';
        const cedulaRecordada = res.funcionario?.ncedulaIdent ?? dto.ncedulaIdent ?? 0;
        const aliasRecordado = res.funcionario?.saliasFuncionario || dto.saliasFuncionario;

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
