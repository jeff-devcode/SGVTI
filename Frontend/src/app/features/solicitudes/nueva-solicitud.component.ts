import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { TurnosService } from '@/core/services/turnos.service';
import { VisitantesService } from '@/core/services/visitantes.service';
import { SalasService } from '@/core/services/salas.service';
import { CatalogosService } from '@/core/services/catalogos.service';
import { AuthService } from '@/core/auth/auth.service';
import { PgVisitanteResponseDto } from '@/core/models/visitante.model';
import { SaimePersonaDto } from '@/core/models/saime.model';
import { PgVisitaCreateDto, PgVisitaResponseDto } from '@/core/models/visita.model';
import { PgTurnoCreateDto, PgTurnoResponseDto } from '@/core/models/turno.model';
import { PgSalaResponseDto } from '@/core/models/sala.model';
import { PgTipoAtencionResponseDto } from '@/core/models/tipo-atencion.model';
import { SaimeService } from '@/core/services/saime.service';
import { SgvtiTicketDialogComponent } from '@/shared/components/ticket-dialog/ticket-dialog.component';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';
import { getApiErrorMessage } from '@/core/http/error.util';
import { forkJoin, of, Observable } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';

@Component({
    selector: 'app-sgvti-nueva-solicitud',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterModule,
        ButtonModule,
        InputTextModule,
        TextareaModule,
        SelectModule,
        CheckboxModule,
        TagModule,
        SgvtiTicketDialogComponent,
        PageHeaderComponent
    ],
    templateUrl: './nueva-solicitud.component.html'
})
export class SgvtiNuevaSolicitudComponent implements OnInit {
    busquedaNacionalidad: string = 'V';
    busquedaCedula: string = '';
    busquedaRealizada: boolean = false;
    buscando: boolean = false;
    visitanteEncontrado: PgVisitanteResponseDto | null = null;
    saimeEncontrado: boolean = false;
    submitted: boolean = false;
    guardando: boolean = false;

    // Flag para condicionar la visualización del ticket al crear (OCULTO por requerimiento 1.d)
    mostrarTicketAlCrear: boolean = false;
    modalTicketVisible: boolean = false;
    turnoGenerado: PgTurnoResponseDto | null = null;

    salasDisponibles: PgSalaResponseDto[] = [];
    motivosDisponibles: PgTipoAtencionResponseDto[] = [];
    private prioridadAnteriorALaRegla: boolean | null = null;
    // 1.a: Formulario con ncedulaIdent de 1 a 9 dígitos numéricos
    solicitudForm = new FormGroup({
        snacionalidad: new FormControl('V', [Validators.required]),
        ncedulaIdent: new FormControl('', [
            Validators.required,
            Validators.pattern(/^\d{1,9}$/),
            Validators.maxLength(9)
        ]),
        sprimerNombre: new FormControl('', [Validators.required]),
        ssegundoNombre: new FormControl(''),
        sprimerApellido: new FormControl('', [Validators.required]),
        ssegundoApellido: new FormControl(''),
        telefono: new FormControl('', [Validators.pattern(/^\d{0,11}$/)]),
        salaId: new FormControl<number | null>(null, [Validators.required]),
        tipoAtencionId: new FormControl<number | null>(null, [Validators.required]),
        prioridad: new FormControl(false),
        bingresoEquipo: new FormControl(false),
        sserialEquipo: new FormControl(''),
        observaciones: new FormControl('')
    });

    constructor(
        public turnosService: TurnosService,
        public visitantesService: VisitantesService,
        public salasService: SalasService,
        public catalogosService: CatalogosService,
        public authService: AuthService,
        private saimeService: SaimeService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        this.cargarCatalogos();
    }

    cargarCatalogos(): void {
        forkJoin({
            salas: this.salasService.listar(true),
            motivos: this.catalogosService.listarTiposAtencion(true)
        }).subscribe({
            next: ({ salas, motivos }) => {
                this.salasDisponibles = salas;
                this.motivosDisponibles = motivos;
                if (salas.length > 0 && !this.solicitudForm.get('salaId')?.value) {
                    const salaId = salas[0].idSala ?? null;
                    this.solicitudForm.patchValue({
                        salaId,
                        tipoAtencionId: this.motivoInicial(salaId)
                    });
                    this.aplicarPrioridadObligatoria();
                }
            },
            error: (error: unknown) => {
                console.error('Error al cargar salas y motivos:', error);
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error al cargar catálogo',
                    detail: getApiErrorMessage(error, 'No se pudieron cargar las salas y sus motivos.')
                });
            }
        });
    }

    get tiposAtencionFiltrados(): PgTipoAtencionResponseDto[] {
        const salaSeleccionada = this.solicitudForm.get('salaId')?.value;
        return this.motivosDisponibles.filter(motivo =>
            Number(motivo.salaId) === Number(salaSeleccionada) &&
            motivo.benabled !== false
        );
    }

    onSalaCambiada(): void {
        const opciones = this.tiposAtencionFiltrados;
        const actual = this.solicitudForm.get('tipoAtencionId')?.value;
        if (!actual || !opciones.some(o => o.idTipoAtencion === actual)) {
            this.solicitudForm.patchValue({ tipoAtencionId: opciones[0]?.idTipoAtencion ?? null });
        }
        this.aplicarPrioridadObligatoria();
    }

    onTipoAtencionCambiado(): void {
        this.aplicarPrioridadObligatoria();
    }

    get esPrioridadObligatoria(): boolean {
        const salaId = this.solicitudForm.get('salaId')?.value;
        const tipoAtencionId = this.solicitudForm.get('tipoAtencionId')?.value;
        const sala = this.salasDisponibles.find(item => Number(item.idSala) === Number(salaId));
        const motivo = this.tiposAtencionFiltrados.find(item =>
            item.idTipoAtencion === tipoAtencionId
        );

        return this.esSalaReclamo(sala?.snombre) &&
            (motivo?.idTipoAtencion === 12 || this.esMotivoCalidadTestigos(motivo?.snombre));
    }

    private motivoInicial(salaId: number | null): number | null {
        return this.motivosDisponibles.find(motivo =>
            Number(motivo.salaId) === Number(salaId) &&
            motivo.benabled !== false
        )?.idTipoAtencion ?? null;
    }

    private aplicarPrioridadObligatoria(): void {
        const control = this.solicitudForm.get('prioridad');
        if (this.esPrioridadObligatoria) {
            if (this.prioridadAnteriorALaRegla === null) {
                this.prioridadAnteriorALaRegla = control?.value === true;
            }
            control?.patchValue(true);
            return;
        }

        if (this.prioridadAnteriorALaRegla !== null) {
            control?.patchValue(this.prioridadAnteriorALaRegla);
            this.prioridadAnteriorALaRegla = null;
        }
    }

    private esMotivoCalidadTestigos(nombre?: string): boolean {
        return (nombre || '').trim().toLocaleLowerCase() === 'calidad de testigos';
    }

    private esSalaReclamo(nombre?: string): boolean {
        const salaNormalizada = (nombre || '').trim().toLocaleLowerCase();
        return salaNormalizada === 'reclamo' || salaNormalizada === 'reclamos';
    }

    onBusquedaCedulaInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const valorLimpio = input.value.replace(/\D/g, '').slice(0, 9);
        input.value = valorLimpio;
        this.busquedaCedula = valorLimpio;
    }

    /**
     * 1.a: Filtra y limpia el ingreso del campo número de cédula para permitir SOLO dígitos numéricos hasta 9 cifras
     */
    onNumeroDocumentoInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const valorLimpio = input.value.replace(/\D/g, '').slice(0, 9);
        input.value = valorLimpio;
        this.solicitudForm.get('ncedulaIdent')?.setValue(valorLimpio, { emitEvent: true });
    }

    onTelefonoInput(event: Event): void {
        const input = event.target as HTMLInputElement;
        const valorLimpio = input.value.replace(/\D/g, '').slice(0, 11);
        input.value = valorLimpio;
        this.solicitudForm.get('telefono')?.setValue(valorLimpio, { emitEvent: true });
    }

    /**
     * Bloquea en tiempo real teclas no numéricas
     */
    onKeyDownNumero(event: KeyboardEvent): boolean {
        if (event.ctrlKey || event.metaKey || event.altKey) return true;
        const permitidas = ['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete', 'Enter', 'Home', 'End'];
        if (permitidas.includes(event.key)) return true;

        if (!/^\d$/.test(event.key)) {
            event.preventDefault();
            return false;
        }
        return true;
    }

    /**
     * Busca primero en SGVTI y consulta SAIME si el visitante aún no está registrado.
     */
    buscarVisitante(): void {
        const cedulaNum = parseInt(this.busquedaCedula.replace(/\D/g, ''), 10);
        if (!cedulaNum || isNaN(cedulaNum)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Documento Requerido',
                detail: 'Ingrese un número de documento válido (1 a 9 dígitos).'
            });
            return;
        }

        if (this.buscando) return;

        this.busquedaRealizada = false;
        this.visitanteEncontrado = null;
        this.saimeEncontrado = false;
        this.establecerDatosVisitanteBloqueados(false);
        this.buscando = true;
        this.visitantesService.buscarPorCedula('V', cedulaNum).pipe(
            switchMap(visitante => {
                return visitante ? of(visitante) : this.visitantesService.buscarPorCedula('E', cedulaNum);
            }),
            switchMap(visitante => {
                if (visitante) {
                    return of({ visitante, personaSaime: null, nacionalidadSaime: null, errorSaime: null });
                }

                return this.buscarSaimePorCedula(cedulaNum).pipe(
                    map(resultado => ({
                        visitante: null,
                        personaSaime: resultado.persona,
                        nacionalidadSaime: resultado.nacionalidad,
                        errorSaime: null
                    })),
                    catchError(error => of({ visitante: null, personaSaime: null, nacionalidadSaime: null, errorSaime: error }))
                );
            })
        ).subscribe({
            next: ({ visitante, personaSaime, nacionalidadSaime, errorSaime }) => {
                this.buscando = false;
                this.busquedaRealizada = true;
                this.saimeEncontrado = false;

                if (visitante) {
                    this.visitanteEncontrado = visitante;
                    this.busquedaNacionalidad = visitante.snacionalidad || 'V';
                    this.solicitudForm.patchValue({
                        snacionalidad: visitante.snacionalidad || this.busquedaNacionalidad,
                        ncedulaIdent: visitante.ncedulaIdent ? String(visitante.ncedulaIdent) : String(cedulaNum),
                        sprimerNombre: visitante.sprimerNombre || '',
                        ssegundoNombre: visitante.ssegundoNombre || '',
                        sprimerApellido: visitante.sprimerApellido || '',
                        ssegundoApellido: visitante.ssegundoApellido || '',
                        telefono: visitante.nnumeroTelfmovil ? String(visitante.nnumeroTelfmovil) : ''
                    });
                    this.establecerDatosVisitanteBloqueados(true);

                    this.messageService.add({
                        severity: 'success',
                        summary: 'Visitante Encontrado',
                        detail: `${visitante.nombreCompleto || visitante.sprimerNombre} registrado en el sistema.`
                    });
                } else if (personaSaime) {
                    this.visitanteEncontrado = null;
                    this.saimeEncontrado = true;
                    this.busquedaNacionalidad = nacionalidadSaime || 'V';
                    this.solicitudForm.patchValue({
                        snacionalidad: this.busquedaNacionalidad,
                        ncedulaIdent: String(personaSaime.numcedula || cedulaNum),
                        sprimerNombre: personaSaime.primerNombre || '',
                        ssegundoNombre: personaSaime.segundoNombre || '',
                        sprimerApellido: personaSaime.primerApellido || '',
                        ssegundoApellido: personaSaime.segundoApellido || '',
                        telefono: ''
                    });
                    this.establecerDatosSaimeBloqueados(personaSaime);
                    this.messageService.add({
                        severity: 'success',
                        summary: 'Datos encontrados en SAIME',
                        detail: 'Verifique los datos consultados; podrá corregirlos antes de emitir la solicitud.'
                    });
                } else {
                    this.visitanteEncontrado = null;
                    this.saimeEncontrado = false;
                    this.establecerDatosVisitanteBloqueados(false);
                    this.solicitudForm.patchValue({
                        snacionalidad: this.busquedaNacionalidad,
                        ncedulaIdent: String(cedulaNum),
                        sprimerNombre: '',
                        ssegundoNombre: '',
                        sprimerApellido: '',
                        ssegundoApellido: '',
                        telefono: ''
                    });
                    this.messageService.add({
                        severity: errorSaime ? 'warn' : 'info',
                        summary: errorSaime ? 'Consulta SAIME no disponible' : 'Nuevo Registro',
                        detail: errorSaime
                            ? `${getApiErrorMessage(errorSaime, 'No fue posible consultar SAIME.')} Puede completar los datos manualmente.`
                            : 'No se encontró en SGVTI ni en SAIME. Complete los datos manualmente para emitir la solicitud.'
                    });
                }
            },
            error: (err) => {
                this.buscando = false;
                const detalle = getApiErrorMessage(err, 'No fue posible consultar al visitante en el servidor.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error de Búsqueda',
                    detail: detalle
                });
            }
        });
    }

    private buscarSaimePorCedula(cedula: number): Observable<{ persona: SaimePersonaDto | null; nacionalidad: string }> {
        return this.saimeService.buscarPorCedula('V', cedula).pipe(
            switchMap(persona => {
                if (persona) {
                    return of({ persona, nacionalidad: (persona.letra || 'V').toUpperCase() });
                }
                return this.saimeService.buscarPorCedula('E', cedula).pipe(
                    map(personaE => ({ persona: personaE, nacionalidad: (personaE?.letra || 'E').toUpperCase() }))
                );
            })
        );
    }

    limpiarFormularioVisitante(): void {
        this.busquedaCedula = '';
        this.busquedaRealizada = false;
        this.visitanteEncontrado = null;
        this.saimeEncontrado = false;
        this.establecerDatosVisitanteBloqueados(false);
        this.solicitudForm.patchValue({
            snacionalidad: 'V',
            ncedulaIdent: '',
            sprimerNombre: '',
            ssegundoNombre: '',
            sprimerApellido: '',
            ssegundoApellido: '',
            telefono: ''
        });
    }

    private establecerDatosVisitanteBloqueados(bloqueados: boolean, bloquearTelefono: boolean = true): void {
        const campos = [
            'snacionalidad',
            'ncedulaIdent',
            'sprimerNombre',
            'ssegundoNombre',
            'sprimerApellido',
            'ssegundoApellido'
        ];
        if (bloquearTelefono) campos.push('telefono');

        for (const campo of campos) {
            const control = this.solicitudForm.get(campo);
            if (bloqueados) {
                control?.disable({ emitEvent: false });
            } else {
                control?.enable({ emitEvent: false });
            }
        }
    }

    private establecerDatosSaimeBloqueados(persona: SaimePersonaDto): void {
        this.establecerDatosVisitanteBloqueados(false);
        this.solicitudForm.get('snacionalidad')?.disable({ emitEvent: false });
        this.solicitudForm.get('ncedulaIdent')?.disable({ emitEvent: false });

        const datos = [
            ['sprimerNombre', persona.primerNombre],
            ['ssegundoNombre', persona.segundoNombre],
            ['sprimerApellido', persona.primerApellido],
            ['ssegundoApellido', persona.segundoApellido]
        ] as const;

        for (const [campo, valor] of datos) {
            const control = this.solicitudForm.get(campo);
            if (valor?.trim()) {
                control?.disable({ emitEvent: false });
            }
        }
    }

    limpiarTodo(): void {
        this.limpiarFormularioVisitante();
        this.submitted = false;
        this.prioridadAnteriorALaRegla = null;
        this.solicitudForm.reset({
            snacionalidad: 'V',
            ncedulaIdent: '',
            sprimerNombre: '',
            ssegundoNombre: '',
            sprimerApellido: '',
            ssegundoApellido: '',
            telefono: '',
            salaId: this.salasDisponibles.length > 0 ? this.salasDisponibles[0].idSala : null,
            tipoAtencionId: this.motivoInicial(this.salasDisponibles[0]?.idSala ?? null),
            prioridad: false,
            bingresoEquipo: false,
            sserialEquipo: '',
            observaciones: ''
        });
        this.aplicarPrioridadObligatoria();
    }

    /**
     * Flujo completo:
     * 1. POST /Visitantes (si no existe)
     * 2. POST /Visitas
     * 3. POST /Turnos
     */
    registrarTurno(): void {
        this.submitted = true;

        if (this.solicitudForm.invalid) {
            this.solicitudForm.markAllAsTouched();
            const cedulaCtrl = this.solicitudForm.get('ncedulaIdent');
            if (cedulaCtrl?.invalid) {
                this.messageService.add({
                    severity: 'error',
                    summary: 'Documento Inválido',
                    detail: 'El documento debe contener entre 1 y 9 dígitos numéricos.'
                });
                return;
            }
            this.messageService.add({
                severity: 'error',
                summary: 'Formulario Incompleto',
                detail: 'Por favor complete todos los campos obligatorios (*).'
            });
            return;
        }

        const raw = this.solicitudForm.getRawValue();
        const cedulaNum = parseInt(raw.ncedulaIdent!.replace(/\D/g, ''), 10);
        const receptorId = this.authService.idFuncionario() || 1;
        const salaId = Number(raw.salaId);
        const tipoAtencionId = Number(raw.tipoAtencionId);

        this.guardando = true;

        // Paso 1: Asegurar Visitante (POST /Visitantes o usar idVisitante existente)
        const asegurarVisitante$: Observable<PgVisitanteResponseDto> = this.visitanteEncontrado && this.visitanteEncontrado.idVisitante
            ? of(this.visitanteEncontrado)
            : this.visitantesService.crear({
                snacionalidad: raw.snacionalidad || 'V',
                ncedulaIdent: cedulaNum,
                sprimerNombre: raw.sprimerNombre!.trim(),
                ssegundoNombre: raw.ssegundoNombre ? raw.ssegundoNombre.trim() : null,
                sprimerApellido: raw.sprimerApellido!.trim(),
                ssegundoApellido: raw.ssegundoApellido ? raw.ssegundoApellido.trim() : null,
                nnumeroTelfmovil: raw.telefono?.trim() || null
            });

        asegurarVisitante$.pipe(
            // Paso 2: Registrar Visita (POST /Visitas)
            switchMap((visitante: PgVisitanteResponseDto) => {
                const visitaDto: PgVisitaCreateDto = {
                    visitanteId: visitante.idVisitante!,
                    tipoAtencionId: tipoAtencionId,
                    receptorId: receptorId,
                    sobservacion: raw.observaciones?.trim() || null,
                    bingresoEquipo: !!raw.bingresoEquipo,
                    sserialEquipo: raw.bingresoEquipo && raw.sserialEquipo ? raw.sserialEquipo.trim() : null
                };
                return this.visitantesService.crearVisita(visitaDto);
            }),
            // Paso 3: Registrar Turno (POST /Turnos)
            switchMap((visita: PgVisitaResponseDto) => {
                const turnoDto: PgTurnoCreateDto = {
                    visitaId: visita.idVisita!,
                    salaId: salaId,
                    sprioridad: raw.prioridad ? 'Prioritario' : 'Normal',
                    funcionarioId: receptorId
                };
                return this.turnosService.crear(turnoDto);
            })
        ).subscribe({
            next: (turnoCreado: PgTurnoResponseDto) => {
                this.guardando = false;
                this.turnoGenerado = turnoCreado;

                // 1.d: El ticket NO se muestra al usuario (oculto condicionado a flag)
                if (this.mostrarTicketAlCrear) {
                    this.modalTicketVisible = true;
                }

                this.messageService.add({
                    severity: 'success',
                    summary: '¡Solicitud y Turno Emitidos!',
                    detail: `Turno ${turnoCreado.scodigo || ('#' + turnoCreado.idTurno)} generado con éxito para ${turnoCreado.nombreVisitante || 'el solicitante'} en ${turnoCreado.nombreSala || 'su sala asignada'}.`
                });

                this.limpiarTodo();
            },
            error: (err) => {
                this.guardando = false;
                console.error('Error al emitir turno/solicitud:', err);
                const mensaje = getApiErrorMessage(err, 'Error al emitir la solicitud en el servidor.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error en Servidor',
                    detail: mensaje
                });
            }
        });
    }

    onNuevaSolicitudDesdeModal(): void {
        this.limpiarTodo();
    }
}
