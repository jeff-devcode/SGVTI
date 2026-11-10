import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CheckboxModule } from 'primeng/checkbox';
import { SelectModule } from 'primeng/select';
import { CommonModule } from '@angular/common';
import { MessageService } from 'primeng/api';
import { AuthService } from '@/core/auth/auth.service';
import { LoginDto } from '@/core/models/auth.model';
import { getApiErrorMessage } from '@/core/http/error.util';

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
        SelectModule
    ],
    template: `
        <div class="relative bg-surface-50 dark:bg-surface-950 flex items-center justify-center min-h-screen min-w-[100vw] overflow-hidden p-4" style="background-image: url('/login-background.png'); background-position: center; background-size: cover; background-repeat: no-repeat;">
            <div class="pointer-events-none absolute inset-0 bg-surface-950/0 dark:bg-surface-950/80"></div>
            <img
                src="cintillo-ministerio.png"
                alt="Ministerio del Poder Popular para el Proceso Social de Trabajo"
                class="absolute top-4 left-4 z-10 w-[min(42vw,360px)] max-sm:w-[190px] h-auto"
                decoding="async" />
            <div class="relative z-10 flex flex-col items-center justify-center w-full max-w-md">

                <!-- Logo & Brand Header -->
                <div class="flex items-center gap-2 mb-6">
                    <div class="bg-primary text-white p-3 rounded-2xl shadow-md">
                        <i class="pi pi-shield text-3xl"></i>
                    </div>
                    <div>
                        <span class="text-3xl font-extrabold text-surface-900 dark:text-surface-0 tracking-wider">SRCV</span>
                        <span class="block text-xs uppercase tracking-widest text-primary font-bold">Sistema de Registro y Control de Visitantes</span>
                    </div>
                </div>

                <!-- Tarjeta de Login -->
                <div class="w-full bg-surface-0 dark:bg-surface-900 p-8 rounded-3xl shadow-xl border border-surface-200 dark:border-surface-800">
                    <div class="text-center mb-6">
                        <h2 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Iniciar Sesión</h2>
                        <p class="text-xs text-muted-color mt-1 mb-0">Ingrese sus credenciales de funcionario institucional</p>
                        <hr class="mt-3 border-surface-200 dark:border-surface-700">
                    </div>

                    <!-- Mensaje de error (ProblemDetails.detail) -->
                    <div *ngIf="mensajeError" class="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                        <i class="pi pi-exclamation-circle text-red-500 text-base"></i>
                        <span>{{ mensajeError }}</span>
                    </div>

                    <form (ngSubmit)="onLogin()" class="space-y-4">
                        <!-- Fila de Nacionalidad y Número de Cédula (1 a 9 dígitos numéricos) -->
                        <div>
                            <label class="block text-surface-900 dark:text-surface-0 font-medium text-sm mb-2">
                                Cédula de Identidad <span class="text-red-500">*</span>
                            </label>
                            <div class="grid grid-cols-12 gap-2">
                                <div class="col-span-4">
                                    <p-select
                                        [options]="opcionesNacionalidad"
                                        [(ngModel)]="snacionalidad"
                                        name="snacionalidad"
                                        optionLabel="label"
                                        optionValue="value"
                                        placeholder="Tipo"
                                        styleClass="w-full" />
                                </div>
                                <div class="col-span-8">
                                    <input
                                        id="ncedulaIdent"
                                        type="text"
                                        pInputText
                                        [(ngModel)]="ncedulaIdentStr"
                                        name="ncedulaIdent"
                                        (input)="onCedulaInput($event)"
                                        maxlength="9"
                                        inputmode="numeric"
                                        pattern="[0-9]*"
                                        placeholder="Ej: 100000001"
                                        class="w-full"
                                        required />
                                </div>
                            </div>
                            <small class="text-[11px] text-muted-color block mt-1">
                                Solo dígitos numéricos (hasta 9 dígitos).
                            </small>
                        </div>

                        <div>
                            <label for="password" class="block text-surface-900 dark:text-surface-0 font-medium text-sm mb-2">
                                Contraseña <span class="text-red-500">*</span>
                            </label>
                            <p-password
                                id="password"
                                [(ngModel)]="password"
                                name="password"
                                [feedback]="false"
                                [toggleMask]="true"
                                placeholder="••••••••"
                                styleClass="w-full"
                                inputStyleClass="w-full"
                                [required]="true"></p-password>
                        </div>

                        <div class="flex items-center justify-between text-sm pt-1">
                            <div class="flex items-center gap-2">
                                <p-checkbox id="rememberme" [(ngModel)]="checked" [binary]="true" name="rememberme"></p-checkbox>
                                <label for="rememberme" class="text-surface-700 dark:text-surface-300 cursor-pointer">Recordarme</label>
                            </div>
                            <a class="font-medium text-primary hover:underline cursor-pointer">¿Olvidó su contraseña?</a>
                        </div>

                        <p-button
                            type="submit"
                            label="Ingresar al Sistema"
                            icon="pi pi-sign-in"
                            severity="primary"
                            [loading]="cargando"
                            styleClass="w-full font-bold py-3 mt-2 shadow" />
                    </form>

                </div>

                <div class="text-center mt-6 text-xs text-muted-color">
                   © 2026 Ministerio del Poder Popular para el Proceso Social de Trabajo (MPPPST) | RIF: G-20000012-0 | Oficina de las Tecnologías de la Información y la Comunicación | Todos los derechos reservados.
                </div>
            </div>
        </div>
    `
})
export class SgvtiLoginComponent {
    snacionalidad: string = '';
    ncedulaIdentStr: string = '';
    password: string = '';
    checked: boolean = false;
    cargando: boolean = false;
    mensajeError: string | null = null;

    opcionesNacionalidad = [
        { label: 'V', value: 'V' },
        { label: 'E', value: 'E' },
        { label: 'J', value: 'J' }
    ];

    constructor(
        private router: Router,
        private authService: AuthService,
        private messageService: MessageService
    ) {}

    onCedulaInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const limpio = input.value.replace(/\D/g, '').slice(0, 9);
        input.value = limpio;
        this.ncedulaIdentStr = limpio;
    }

    onLogin(): void {
        this.mensajeError = null;
        const cedulaNum = parseInt(this.ncedulaIdentStr.replace(/\D/g, ''), 10);

        if (!this.snacionalidad) {
            this.mensajeError = 'Debe seleccionar la nacionalidad de la cédula.';
            return;
        }

        if (!cedulaNum || isNaN(cedulaNum)) {
            this.mensajeError = 'Debe ingresar un número de cédula válido (1 a 9 dígitos).';
            return;
        }

        if (!this.password) {
            this.mensajeError = 'Debe ingresar su contraseña.';
            return;
        }

        const dto: LoginDto = {
            snacionalidad: this.snacionalidad,
            ncedulaIdent: cedulaNum,
            password: this.password
        };

        this.cargando = true;
        this.authService.login(dto).subscribe({
            next: (res) => {
                this.cargando = false;
                this.messageService.add({
                    severity: 'success',
                    summary: 'Bienvenido',
                    detail: res.mensaje || 'Autenticación exitosa'
                });
                this.navegarSegunRol();
            },
            error: (err) => {
                this.cargando = false;
                // Mostrar "detail" del ProblemDetails si existe
                this.mensajeError = getApiErrorMessage(err, 'No fue posible iniciar sesión. Verifique sus credenciales.');
            }
        });
    }

    private navegarSegunRol(): void {
        this.router.navigate(['/sgvti/dashboard']);
    }
}
