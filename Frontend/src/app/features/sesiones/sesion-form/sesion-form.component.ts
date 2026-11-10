import { Component, OnInit, OnChanges, SimpleChanges, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { MessageService } from 'primeng/api';
import { RolesService } from '@/core/services/roles.service';
import { SalasService } from '@/core/services/salas.service';
import { FuncionariosService } from '@/core/services/funcionarios.service';
import { AuthService } from '@/core/auth/auth.service';
import {
    PgFuncionarioResponseDto,
    RegisterFuncionarioDto,
    PgFuncionarioUpdateDto
} from '@/core/models/funcionario.model';
import { PgRolResponseDto } from '@/core/models/rol.model';
import { PgSalaResponseDto } from '@/core/models/sala.model';
import { getApiErrorMessage } from '@/core/http/error.util';

/**
 * Validador para confirmar que la contraseña y confirmación coincidan
 */
function passwordMatchValidator(group: AbstractControl): ValidationErrors | null {
    const password = group.get('password')?.value;
    const confirmPassword = group.get('confirmPassword')?.value;
    if (password && confirmPassword && password !== confirmPassword) {
        return { passwordMismatch: true };
    }
    return null;
}

@Component({
    selector: 'app-sesion-form',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        InputTextModule,
        SelectModule,
        ButtonModule,
        MessageModule
    ],
    template: `
        <form [formGroup]="form" (ngSubmit)="guardar()" class="flex flex-col gap-5">
            <!-- Alerta informativa si un Coordinador intenta editar a un Administrador o a sí mismo -->
            <div *ngIf="edicionBloqueada()" class="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 rounded-lg text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
                <i class="pi pi-lock text-red-600"></i>
                <span>{{ motivoBloqueo() }}</span>
            </div>

            <!-- Fila Cédula & Nacionalidad (En Alta: prellenada / En Edición: modo lectura) -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                        Nacionalidad <span class="text-red-500">*</span>
                    </label>
                    <p-select
                        [options]="nacionalidades"
                        optionLabel="label"
                        optionValue="value"
                        formControlName="snacionalidad"
                        class="w-full"
                        [style]="{ width: '100%' }" />
                </div>

                <div class="md:col-span-2">
                    <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                        Número de Cédula <span class="text-red-500">*</span>
                    </label>
                    <input
                        pInputText
                        type="text"
                        formControlName="ncedulaIdent"
                        class="w-full"
                        maxlength="9"
                        inputmode="numeric"
                        placeholder="Ej. 12345678"
                        (input)="filtrarSoloNumeros($event)" />
                    <small *ngIf="form.get('ncedulaIdent')?.invalid && form.get('ncedulaIdent')?.touched" class="text-red-500 block mt-1">
                        Debe ingresar un número de cédula válido (1 a 9 dígitos).
                    </small>
                </div>
            </div>

            <!-- Fila Nombres -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                        Primer Nombre <span class="text-red-500">*</span>
                    </label>
                    <input
                        pInputText
                        type="text"
                        formControlName="sprimerNombre"
                        class="w-full"
                        maxlength="100"
                        placeholder="Primer nombre (mín. 2 letras)" />
                    <small *ngIf="form.get('sprimerNombre')?.invalid && form.get('sprimerNombre')?.touched" class="text-red-500 block mt-1">
                        El primer nombre es obligatorio (2 a 100 caracteres).
                    </small>
                </div>

                <div>
                    <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                        Segundo Nombre <span class="text-muted-color text-xs font-normal">(opcional)</span>
                    </label>
                    <input
                        pInputText
                        type="text"
                        formControlName="ssegundoNombre"
                        class="w-full"
                        maxlength="100"
                        placeholder="Segundo nombre" />
                </div>
            </div>

            <!-- Fila Apellidos -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                        Primer Apellido <span class="text-red-500">*</span>
                    </label>
                    <input
                        pInputText
                        type="text"
                        formControlName="sprimerApellido"
                        class="w-full"
                        maxlength="100"
                        placeholder="Primer apellido (mín. 2 letras)" />
                    <small *ngIf="form.get('sprimerApellido')?.invalid && form.get('sprimerApellido')?.touched" class="text-red-500 block mt-1">
                        El primer apellido es obligatorio (2 a 100 caracteres).
                    </small>
                </div>

                <div>
                    <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                        Segundo Apellido <span class="text-muted-color text-xs font-normal">(opcional)</span>
                    </label>
                    <input
                        pInputText
                        type="text"
                        formControlName="ssegundoApellido"
                        class="w-full"
                        maxlength="100"
                        placeholder="Segundo apellido" />
                </div>
            </div>

            <!-- Contraseñas (Solo visibles y obligatorias en Modo Alta) -->
            <div *ngIf="modo === 'alta'" class="p-4 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-200 dark:border-surface-700 flex flex-col gap-4">
                <div class="flex items-center gap-2 text-primary font-semibold text-sm">
                    <i class="pi pi-key"></i>
                    <span>Credenciales de Acceso a SRCV</span>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                            Contraseña <span class="text-red-500">*</span>
                        </label>
                        <input
                            pInputText
                            type="password"
                            formControlName="password"
                            class="w-full"
                            placeholder="Mín. 6 caracteres (Mayús, minús, número)" />
                        <small *ngIf="form.get('password')?.invalid && form.get('password')?.touched" class="text-red-500 block mt-1">
                            Mínimo 6 caracteres, al menos 1 mayúscula, 1 minúscula y 1 número.
                        </small>
                    </div>

                    <div>
                        <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                            Confirmar Contraseña <span class="text-red-500">*</span>
                        </label>
                        <input
                            pInputText
                            type="password"
                            formControlName="confirmPassword"
                            class="w-full"
                            placeholder="Repita la contraseña exactamente" />
                        <small *ngIf="form.hasError('passwordMismatch') && form.get('confirmPassword')?.touched" class="text-red-500 block mt-1">
                            Las contraseñas no coinciden.
                        </small>
                    </div>
                </div>
            </div>

            <!-- Fila Rol y Sala Institucional -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200 mb-1">
                        Rol Institucional <span class="text-red-500">*</span>
                    </label>
                    <p-select
                        [options]="rolesDisponibles()"
                        optionLabel="sdescripcion"
                        optionValue="idRol"
                        formControlName="rolId"
                        placeholder="Seleccione un rol"
                        appendTo="body"
                        scrollHeight="200px"
                        class="w-full"
                        [style]="{ width: '100%' }" />
                    <small *ngIf="form.get('rolId')?.invalid && form.get('rolId')?.touched" class="text-red-500 block mt-1">
                        Debe seleccionar un rol para el funcionario.
                    </small>
                </div>

                <!-- Sala: Visible y obligatoria SOLO si el rol seleccionado es Funcionario -->
                <div>
                    <div class="flex items-center justify-between mb-1">
                        <label class="block text-sm font-semibold text-surface-700 dark:text-surface-200">
                            Sala Asignada 
                            <span *ngIf="esRolFuncionario()" class="text-red-500">*</span>
                        </label>
                        <span *ngIf="!esRolFuncionario()" class="text-xs text-muted-color italic">
                            (Solo aplicable para rol Funcionario)
                        </span>
                    </div>

                    <p-select
                        *ngIf="esRolFuncionario()"
                        [options]="salasDisponibles()"
                        optionLabel="snombre"
                        optionValue="idSala"
                        formControlName="salaId"
                        placeholder="Seleccione la sala de atención"
                        appendTo="body"
                        scrollHeight="200px"
                        class="w-full"
                        [style]="{ width: '100%' }" />

                    <div *ngIf="!esRolFuncionario()" class="w-full p-2.5 bg-surface-100 dark:bg-surface-800 text-muted-color rounded-lg text-sm border border-surface-200 dark:border-surface-700">
                        <i class="pi pi-info-circle mr-1 text-xs"></i>
                        Este rol no opera desde una sala asignada.
                    </div>

                    <small *ngIf="esRolFuncionario() && form.get('salaId')?.invalid && form.get('salaId')?.touched" class="text-red-500 block mt-1">
                        Debe asignar una sala activa al Funcionario de atención.
                    </small>
                </div>
            </div>

            <!-- Botones de Acción -->
            <div class="flex justify-end gap-3 mt-4 pt-3 border-t border-surface-200 dark:border-surface-700">
                <p-button
                    type="button"
                    label="Cancelar"
                    icon="pi pi-times"
                    severity="secondary"
                    [outlined]="true"
                    (onClick)="onCancelar()" />

                <p-button
                    type="submit"
                    [label]="modo === 'alta' ? 'Registrar Funcionario' : 'Guardar Cambios'"
                    [icon]="modo === 'alta' ? 'pi pi-user-plus' : 'pi pi-check'"
                    [loading]="guardando()"
                    [disabled]="form.invalid || edicionBloqueada()" />
            </div>
        </form>
    `
})
export class SesionFormComponent implements OnInit, OnChanges {
    @Input() modo: 'alta' | 'edicion' = 'alta';
    @Input() funcionario?: PgFuncionarioResponseDto;
    @Input() initialNacionalidad: string = 'V';
    @Input() initialCedula?: number;

    @Output() guardado = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() cancelar = new EventEmitter<void>();

    private fb = inject(FormBuilder);
    private authService = inject(AuthService);
    private funcionariosService = inject(FuncionariosService);
    private rolesService = inject(RolesService);
    private salasService = inject(SalasService);
    private messageService = inject(MessageService);

    form!: FormGroup;
    guardando = signal<boolean>(false);
    roles = signal<PgRolResponseDto[]>([]);
    salas = signal<PgSalaResponseDto[]>([]);
    esRolFuncionario = signal<boolean>(false);
    edicionBloqueada = signal<boolean>(false);
    motivoBloqueo = signal<string>('');

    nacionalidades = [
        { label: 'V - Venezolano', value: 'V' },
        { label: 'E - Extranjero', value: 'E' },
        { label: 'J - Jurídico / Especial', value: 'J' }
    ];

    rolesDisponibles = signal<PgRolResponseDto[]>([]);
    salasDisponibles = signal<PgSalaResponseDto[]>([]);

    ngOnInit(): void {
        this.inicializarFormulario();
        this.cargarCatalogos();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (this.form) {
            if (changes['funcionario'] || changes['modo']) {
                this.aplicarDatos();
            }
        }
    }

    private inicializarFormulario(): void {
        this.form = this.fb.group({
            snacionalidad: [this.initialNacionalidad || 'V', [Validators.required, Validators.pattern(/^[VEJvej]$/)]],
            ncedulaIdent: [
                this.initialCedula ? String(this.initialCedula) : '',
                [Validators.required, Validators.pattern(/^\d{1,9}$/)]
            ],
            sprimerNombre: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
            ssegundoNombre: ['', [Validators.maxLength(100)]],
            sprimerApellido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
            ssegundoApellido: ['', [Validators.maxLength(100)]],
            password: [''],
            confirmPassword: [''],
            rolId: [null as number | null, [Validators.required]],
            salaId: [{ value: null as number | null, disabled: true }],
        }, {
            validators: this.modo === 'alta' ? [passwordMatchValidator] : []
        });

        // Configurar validaciones condicionales según modo
        this.configurarValidacionesModo();

        // Escuchar cambios en rolId para activar o desactivar salaId
        this.form.get('rolId')?.valueChanges.subscribe(rolId => {
            this.evaluarAsignacionSala(rolId);
        });

        this.aplicarDatos();
    }

    private configurarValidacionesModo(): void {
        const passCtrl = this.form.get('password');
        const confirmCtrl = this.form.get('confirmPassword');
        const cedulaCtrl = this.form.get('ncedulaIdent');
        const nacCtrl = this.form.get('snacionalidad');
        const datosPersonales = ['sprimerNombre', 'ssegundoNombre', 'sprimerApellido', 'ssegundoApellido'];

        if (this.modo === 'alta') {
            passCtrl?.setValidators([
                Validators.required,
                Validators.minLength(6),
                Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/)
            ]);
            confirmCtrl?.setValidators([Validators.required]);
            cedulaCtrl?.enable();
            nacCtrl?.enable();
            datosPersonales.forEach(campo => this.form.get(campo)?.enable());
        } else {
            passCtrl?.clearValidators();
            passCtrl?.setValue('');
            confirmCtrl?.clearValidators();
            confirmCtrl?.setValue('');
            // En edición la cédula y nacionalidad no deben mutarse
            cedulaCtrl?.disable();
            nacCtrl?.disable();
            datosPersonales.forEach(campo => this.form.get(campo)?.disable());
        }

        passCtrl?.updateValueAndValidity();
        confirmCtrl?.updateValueAndValidity();
    }

    private cargarCatalogos(): void {
        this.rolesService.listar().subscribe({
            next: (data) => {
                this.roles.set(data || []);
                this.filtrarRolesSegunUsuarioActual();
                if (this.form.get('rolId')?.value) {
                    this.evaluarAsignacionSala(this.form.get('rolId')?.value);
                }
            },
            error: (err) => console.error('Error al cargar roles:', err)
        });

        this.salasService.listar(this.modo !== 'edicion').subscribe({
            next: (data) => {
                this.salas.set(data || []);
                this.salasDisponibles.set(data || []);
            },
            error: (err) => console.error('Error al cargar salas:', err)
        });
    }

    private filtrarRolesSegunUsuarioActual(): void {
        const userRole = this.authService.userRole()?.toLowerCase();
        let lista = [...this.roles()];

        // Regla: El Coordinador NO puede asignar rol "Administrador"
        if (userRole === 'coordinador') {
            lista = lista.filter(r => r.sdescripcion?.toLowerCase() !== 'administrador');
        }

        this.rolesDisponibles.set(lista);
    }

    private evaluarAsignacionSala(rolId: number | null): void {
        if (!rolId) {
            this.esRolFuncionario.set(false);
            const salaCtrl = this.form.get('salaId');
            salaCtrl?.clearValidators();
            salaCtrl?.setValue(null);
            salaCtrl?.disable();
            salaCtrl?.updateValueAndValidity();
            return;
        }

        const rolObj = this.roles().find(r => Number(r.idRol) === Number(rolId));
        if (!rolObj) {
            return;
        }
        const descripcionRol = rolObj?.sdescripcion
            ?.normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase();
        const esFuncionario = descripcionRol?.startsWith('funcionario') ?? false;
        this.esRolFuncionario.set(esFuncionario);

        const salaCtrl = this.form.get('salaId');
        if (esFuncionario) {
            salaCtrl?.enable();
            salaCtrl?.setValidators([Validators.required]);
        } else {
            salaCtrl?.clearValidators();
            salaCtrl?.setValue(null);
            salaCtrl?.disable();
        }
        salaCtrl?.updateValueAndValidity();
    }

    private aplicarDatos(): void {
        if (!this.form) return;

        this.configurarValidacionesModo();

        if (this.modo === 'edicion' && this.funcionario) {
            this.verificarRestriccionesCoordinador();

            this.form.patchValue({
                snacionalidad: this.funcionario.snacionalidad || 'V',
                ncedulaIdent: this.funcionario.ncedulaIdent ? String(this.funcionario.ncedulaIdent) : '',
                sprimerNombre: this.funcionario.sprimerNombre || '',
                ssegundoNombre: this.funcionario.ssegundoNombre || '',
                sprimerApellido: this.funcionario.sprimerApellido || '',
                ssegundoApellido: this.funcionario.ssegundoApellido || '',
                rolId: this.funcionario.rolId ? Number(this.funcionario.rolId) : null,
                salaId: this.funcionario.salaId ? Number(this.funcionario.salaId) : null,
            });

            this.evaluarAsignacionSala(this.funcionario.rolId ? Number(this.funcionario.rolId) : null);
        } else {
            this.edicionBloqueada.set(false);
            this.motivoBloqueo.set('');

            if (this.initialNacionalidad) {
                this.form.patchValue({ snacionalidad: this.initialNacionalidad });
            }
            if (this.initialCedula) {
                this.form.patchValue({ ncedulaIdent: String(this.initialCedula) });
            }
        }
    }

    private verificarRestriccionesCoordinador(): void {
        const userRole = this.authService.userRole()?.toLowerCase();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (userRole === 'coordinador' && this.funcionario) {
            // Regla: No puede modificarse a sí mismo
            if (this.funcionario.idFuncionario === currentUserId) {
                this.edicionBloqueada.set(true);
                this.motivoBloqueo.set('Como Coordinador, no tienes permisos para modificar tu propia cuenta institucional.');
                this.form.disable();
                return;
            }

            // Regla: No puede modificar a usuarios con rol Administrador
            if (this.funcionario.nombreRol?.toLowerCase() === 'administrador') {
                this.edicionBloqueada.set(true);
                this.motivoBloqueo.set('No tienes permisos para modificar cuentas con rol de Administrador.');
                this.form.disable();
                return;
            }
        }

        this.edicionBloqueada.set(false);
        this.motivoBloqueo.set('');
        this.form.enable();
        if (this.modo === 'edicion') {
            this.form.get('ncedulaIdent')?.disable();
            this.form.get('snacionalidad')?.disable();
            this.form.get('sprimerNombre')?.disable();
            this.form.get('ssegundoNombre')?.disable();
            this.form.get('sprimerApellido')?.disable();
            this.form.get('ssegundoApellido')?.disable();
        }
    }

    filtrarSoloNumeros(event: any): void {
        const input = event.target as HTMLInputElement;
        const limpio = input.value.replace(/\D/g, '').slice(0, 9);
        this.form.patchValue({ ncedulaIdent: limpio });
    }

    guardar(): void {
        if (this.form.invalid || this.edicionBloqueada()) {
            this.form.markAllAsTouched();
            return;
        }

        this.guardando.set(true);
        const raw = this.form.getRawValue();

        if (this.modo === 'alta') {
            const dto: RegisterFuncionarioDto = {
                snacionalidad: (raw.snacionalidad || 'V').toUpperCase(),
                ncedulaIdent: Number(raw.ncedulaIdent),
                sprimerNombre: (raw.sprimerNombre || '').trim(),
                ssegundoNombre: raw.ssegundoNombre ? raw.ssegundoNombre.trim() : null,
                sprimerApellido: (raw.sprimerApellido || '').trim(),
                ssegundoApellido: raw.ssegundoApellido ? raw.ssegundoApellido.trim() : null,
                password: raw.password,
                confirmPassword: raw.confirmPassword,
                rolId: Number(raw.rolId),
                salaId: this.esRolFuncionario() && raw.salaId ? Number(raw.salaId) : 11
            };

            this.authService.register(dto).subscribe({
                next: (res) => {
                    this.guardando.set(false);
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Funcionario Registrado',
                        detail: `Se registró con éxito al funcionario ${dto.sprimerNombre} ${dto.sprimerApellido}.`
                    });
                    this.guardado.emit(res);
                },
                error: (err) => {
                    this.guardando.set(false);
                    const detalle = getApiErrorMessage(err, 'No se pudo completar el registro del funcionario.');
                    if (err.status === 409) {
                        this.messageService.add({
                            severity: 'warn',
                            summary: 'Cédula ya registrada',
                            detail: 'La cédula ingresada ya pertenece a un funcionario activo en el sistema.'
                        });
                    } else {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error al registrar',
                            detail: detalle
                        });
                    }
                }
            });
        } else {
            if (!this.funcionario?.idFuncionario) {
                this.guardando.set(false);
                return;
            }

            const dto: PgFuncionarioUpdateDto = {
                sprimerNombre: (raw.sprimerNombre || '').trim(),
                ssegundoNombre: raw.ssegundoNombre ? raw.ssegundoNombre.trim() : null,
                sprimerApellido: (raw.sprimerApellido || '').trim(),
                ssegundoApellido: raw.ssegundoApellido ? raw.ssegundoApellido.trim() : null,
                rolId: Number(raw.rolId),
                salaId: this.esRolFuncionario() && raw.salaId ? Number(raw.salaId) : 11
            };

            this.funcionariosService.actualizar(this.funcionario.idFuncionario, dto).subscribe({
                next: (actualizado) => {
                    this.guardando.set(false);
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Funcionario Actualizado',
                        detail: 'Los datos del funcionario han sido actualizados exitosamente.'
                    });
                    this.guardado.emit(actualizado);
                },
                error: (err) => {
                    this.guardando.set(false);
                    const detalle = getApiErrorMessage(err, 'No se pudo actualizar el funcionario.');
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error al actualizar',
                        detail: detalle
                    });
                }
            });
        }
    }

    onCancelar(): void {
        this.cancelar.emit();
    }
}
