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
    templateUrl: './sesion-form.component.html'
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
                            summary: 'Documento ya registrado',
                            detail: 'El documento ingresado ya pertenece a un funcionario activo en el sistema.'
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
