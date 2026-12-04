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
import { AuthService, ROL_IDS } from '@/core/auth/auth.service';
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
    @Input() initialDatosPersonales?: Partial<Pick<PgFuncionarioResponseDto, 'sprimerNombre' | 'ssegundoNombre' | 'sprimerApellido' | 'ssegundoApellido'>> | null;
    @Input() bloquearDatosPersonales = false;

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

    rolesDisponibles = signal<PgRolResponseDto[]>([]);
    salasDisponibles = signal<PgSalaResponseDto[]>([]);

    // Evita que la carga inicial del formulario se interprete como un cambio de sala.
    private aplicandoDatos = false;

    get nombreRolSala(): string {
        const rolId = Number(this.form?.get('rolId')?.value);
        return this.roles().find(rol => Number(rol.idRol) === rolId)?.sdescripcion || 'rol seleccionado';
    }

    ngOnInit(): void {
        this.inicializarFormulario();
        this.cargarCatalogos();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (this.form) {
            if (changes['funcionario'] || changes['modo'] || changes['initialDatosPersonales'] || changes['bloquearDatosPersonales']) {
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
            saliasFuncionario: [''],
        }, {
            validators: this.modo === 'alta' ? [passwordMatchValidator] : []
        });

        // Configurar validaciones condicionales según modo
        this.configurarValidacionesModo();

        // Escuchar cambios en rolId para activar o desactivar salaId
        this.form.get('rolId')?.valueChanges.subscribe(rolId => {
            this.evaluarAsignacionSala(rolId);
        });

        // Al cambiar de sala en edición, se limpia el alias para que el backend
        // lo regenere con el prefijo de la nueva sala.
        this.form.get('salaId')?.valueChanges.subscribe(() => {
            if (this.aplicandoDatos || this.modo !== 'edicion' || !this.esRolFuncionario()) return;
            this.form.get('saliasFuncionario')?.setValue('');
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
            if (this.bloquearDatosPersonales) {
                cedulaCtrl?.disable();
                nacCtrl?.disable();
                const datosSaime = [
                    { campo: 'sprimerNombre', valor: this.initialDatosPersonales?.sprimerNombre },
                    { campo: 'ssegundoNombre', valor: this.initialDatosPersonales?.ssegundoNombre },
                    { campo: 'sprimerApellido', valor: this.initialDatosPersonales?.sprimerApellido },
                    { campo: 'ssegundoApellido', valor: this.initialDatosPersonales?.ssegundoApellido }
                ];
                datosSaime.forEach(({ campo, valor }) => {
                    if (valor?.trim()) this.form.get(campo)?.disable();
                });
            }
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
                // Al cargar las salas se resuelve la sala "Otros" de los roles
                // que no son agente de atención.
                if (this.form.get('rolId')?.value) {
                    this.evaluarAsignacionSala(this.form.get('rolId')?.value);
                }
            },
            error: (err) => console.error('Error al cargar salas:', err)
        });
    }

    private filtrarRolesSegunUsuarioActual(): void {
        const userRoleId = this.authService.assignedRoleId();
        let lista = [...this.roles()];

        // Regla: El Coordinador NO puede asignar rol "Administrador"
        if (userRoleId === ROL_IDS.coordinador) {
            lista = lista.filter(r => r.idRol !== ROL_IDS.administrador);
        }

        this.rolesDisponibles.set(lista);
    }

    private evaluarAsignacionSala(rolId: number | null): void {
        const salaCtrl = this.form.get('salaId');

        if (!rolId) {
            this.esRolFuncionario.set(false);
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

        const esFuncionario = this.esRolAgenteAtencion(rolObj);
        this.esRolFuncionario.set(esFuncionario);

        if (esFuncionario) {
            // Si venía de la sala "Otros" (rol administrativo), se limpia para
            // obligar a seleccionar una sala real de atención.
            const salaActual = Number(salaCtrl?.value);
            const salaOtrosId = this.obtenerSalaOtrosId();
            if (!salaActual || (salaOtrosId !== null && salaActual === salaOtrosId)) {
                salaCtrl?.setValue(null);
            }
            salaCtrl?.enable();
            salaCtrl?.setValidators([Validators.required]);
        } else {
            // Los roles que no son agente de atención se asignan a la sala "Otros".
            salaCtrl?.clearValidators();
            salaCtrl?.setValue(this.obtenerSalaOtrosId());
            salaCtrl?.disable();
        }
        salaCtrl?.updateValueAndValidity();
    }

    /**
     * Determina si el rol opera desde una sala de atención.
     * Se apoya en el id histórico y en la descripción del rol.
     */
    private esRolAgenteAtencion(rol: PgRolResponseDto): boolean {
        const descripcion = (rol.sdescripcion || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase();

        return Number(rol.idRol) === ROL_IDS.funcionario
            || descripcion.includes('agente')
            || descripcion.startsWith('funcionario');
    }

    /**
     * Busca el id de la sala "Otros" usada por los roles que no operan desde sala.
     */
    private obtenerSalaOtrosId(): number | null {
        const sala = this.salasDisponibles().find(s =>
            (s.snombre || '').trim().toLowerCase() === 'otros'
        );
        return sala?.idSala ? Number(sala.idSala) : null;
    }

    private aplicarDatos(): void {
        if (!this.form) return;

        this.configurarValidacionesModo();

        if (this.modo === 'edicion' && this.funcionario) {
            this.verificarRestriccionesCoordinador();

            this.aplicandoDatos = true;
            try {
                this.form.patchValue({
                    snacionalidad: this.funcionario.snacionalidad || 'V',
                    ncedulaIdent: this.funcionario.ncedulaIdent ? String(this.funcionario.ncedulaIdent) : '',
                    sprimerNombre: this.funcionario.sprimerNombre || '',
                    ssegundoNombre: this.funcionario.ssegundoNombre || '',
                    sprimerApellido: this.funcionario.sprimerApellido || '',
                    ssegundoApellido: this.funcionario.ssegundoApellido || '',
                    rolId: this.funcionario.rolId ? Number(this.funcionario.rolId) : null,
                    salaId: this.funcionario.salaId ? Number(this.funcionario.salaId) : null,
                    saliasFuncionario: this.funcionario.saliasFuncionario || '',
                });

                this.evaluarAsignacionSala(this.funcionario.rolId ? Number(this.funcionario.rolId) : null);
            } finally {
                this.aplicandoDatos = false;
            }
        } else {
            this.edicionBloqueada.set(false);
            this.motivoBloqueo.set('');

            if (this.initialNacionalidad) {
                this.form.patchValue({ snacionalidad: this.initialNacionalidad });
            }
            if (this.initialCedula) {
                this.form.patchValue({ ncedulaIdent: String(this.initialCedula) });
            }
            if (this.initialDatosPersonales) {
                this.form.patchValue({
                    sprimerNombre: this.initialDatosPersonales.sprimerNombre || '',
                    ssegundoNombre: this.initialDatosPersonales.ssegundoNombre || '',
                    sprimerApellido: this.initialDatosPersonales.sprimerApellido || '',
                    ssegundoApellido: this.initialDatosPersonales.ssegundoApellido || ''
                });
            }
        }
    }

    private verificarRestriccionesCoordinador(): void {
        const userRoleId = this.authService.assignedRoleId();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (userRoleId === ROL_IDS.coordinador && this.funcionario) {
            // Regla: No puede modificarse a sí mismo
            if (this.funcionario.idFuncionario === currentUserId) {
                this.edicionBloqueada.set(true);
                this.motivoBloqueo.set(`Como ${this.authService.userRole() || 'tu rol'}, no tienes permisos para modificar tu propia cuenta institucional.`);
                this.form.disable();
                return;
            }

            // Regla: No puede modificar a usuarios con rol Administrador
            if (this.funcionario.rolId === ROL_IDS.administrador) {
                this.edicionBloqueada.set(true);
                this.motivoBloqueo.set(`No tienes permisos para modificar cuentas con rol de ${this.funcionario.nombreRol || 'ese rol'}.`);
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
                salaId: this.esRolFuncionario() && raw.salaId
                    ? Number(raw.salaId)
                    : (this.obtenerSalaOtrosId() ?? Number(this.salasDisponibles().find(s => s.benabled)?.idSala ?? 11)),
                saliasFuncionario: (raw.saliasFuncionario || '').trim() || undefined
            };

            this.authService.register(dto).subscribe({
                next: (res) => {
                    this.guardando.set(false);
                    const alias = res.funcionario?.saliasFuncionario;
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Funcionario Registrado',
                        detail: `Se registró con éxito al funcionario ${dto.sprimerNombre} ${dto.sprimerApellido}.${alias ? ` Alias: ${alias}.` : ''}`
                    });
                    this.guardado.emit(res.funcionario);
                },
                error: (err) => {
                    this.guardando.set(false);
                    const detalle = getApiErrorMessage(err, 'No se pudo completar el registro del funcionario.');
                    // Un 409 puede ser por cédula duplicada o por alias duplicado;
                    // se muestra el mensaje del backend para no confundir al usuario.
                    this.messageService.add({
                        severity: err.status === 409 ? 'warn' : 'error',
                        summary: err.status === 409 ? 'Registro duplicado' : 'Error al registrar',
                        detail: detalle
                    });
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
                salaId: this.esRolFuncionario() && raw.salaId
                    ? Number(raw.salaId)
                    : (this.obtenerSalaOtrosId() ?? Number(this.funcionario?.salaId ?? this.salasDisponibles().find(s => s.benabled)?.idSala ?? 11)),
                // Se envía cadena vacía (no null) para que el backend regenere el alias
                // cuando el usuario lo borra o cambia de sala.
                saliasFuncionario: (raw.saliasFuncionario || '').trim()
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
