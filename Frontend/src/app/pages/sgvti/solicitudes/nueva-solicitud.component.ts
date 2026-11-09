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
import { SgvtiService } from '../services/sgvti.service';
import { AuthService } from '../../../services/auth.service';
import {
    PgVisitanteResponseDto,
    PgVisitanteCreateDto,
    PgVisitaCreateDto,
    PgVisitaResponseDto,
    PgTurnoCreateDto,
    PgTurnoResponseDto,
    PgSalaResponseDto,
    PgTipoAtencionResponseDto
} from '../models/sgvti.models';
import { SgvtiTicketDialogComponent } from '../components/ticket-dialog/ticket-dialog.component';
import { getApiErrorMessage } from '../../../utils/error.util';
import { of, Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';

export interface OpcionNacionalidad {
    label: string;
    value: string;
}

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
        SgvtiTicketDialogComponent
    ],
    template: `
        <div class="grid grid-cols-12 gap-6">
            <!-- Encabezado de la página -->
            <div class="col-span-12">
                <div class="card mb-0">
                    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                            <div class="flex items-center gap-2 mb-1">
                                <i class="pi pi-file-edit text-primary text-2xl"></i>
                                <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">
                                    Recepción y Registro de Solicitudes
                                </h1>
                            </div>
                            <p class="text-muted-color m-0 text-sm">
                                Busque al visitante por cédula o regístrelo para emitir su turno y solicitud de atención.
                            </p>
                        </div>
                        <div class="flex gap-2">
                            <p-button
                                *ngIf="!authService.isReceptor()"
                                label="Control de Solicitudes"
                                icon="pi pi-list"
                                severity="secondary"
                                [outlined]="true"
                                routerLink="/sgvti/solicitudes" />
                            <p-button
                                label="Monitor de Salas (TV)"
                                icon="pi pi-desktop"
                                severity="info"
                                [outlined]="true"
                                routerLink="/sgvti/turnos" />
                        </div>
                    </div>
                </div>
            </div>

            <!-- Paso 1: Búsqueda o Registro del Visitante -->
            <div class="col-span-12 lg:col-span-6">
                <div class="card h-full flex flex-col justify-between" [formGroup]="solicitudForm">
                    <div>
                        <div class="flex items-center justify-between border-b border-surface-200 dark:border-surface-700 pb-3 mb-4">
                            <div class="flex items-center gap-2">
                                <span class="bg-primary/10 text-primary font-bold rounded-full w-8 h-8 flex items-center justify-center text-sm">1</span>
                                <h2 class="text-lg font-semibold text-surface-900 dark:text-surface-0 m-0">Datos del Solicitante</h2>
                            </div>
                            <p-tag *ngIf="visitanteEncontrado" value="Registrado en BD" severity="success" icon="pi pi-check" />
                            <p-tag *ngIf="busquedaRealizada && !visitanteEncontrado" value="Nuevo Registro" severity="info" icon="pi pi-user-plus" />
                        </div>

                        <!-- Barra de Búsqueda de Cédula/Documento por GET /Visitantes/cedula/{nacionalidad}/{cedula} -->
                        <div class="mb-5 bg-surface-50 dark:bg-surface-800/50 p-4 rounded-xl border border-surface-200 dark:border-surface-700">
                            <label class="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                                <i class="pi pi-search mr-1"></i> Buscar por Cédula en el sistema:
                            </label>
                            <div class="grid grid-cols-12 gap-2">
                                <div class="col-span-3 sm:col-span-3">
                                    <p-select
                                        [options]="opcionesNacionalidad"
                                        [(ngModel)]="busquedaNacionalidad"
                                        [ngModelOptions]="{standalone: true}"
                                        optionLabel="label"
                                        optionValue="value"
                                        styleClass="w-full" />
                                </div>
                                <div class="col-span-6 sm:col-span-6">
                                    <input
                                        pInputText
                                        type="text"
                                        [(ngModel)]="busquedaCedula"
                                        [ngModelOptions]="{standalone: true}"
                                        (input)="onBusquedaCedulaInput($event)"
                                        (keyup.enter)="buscarVisitante()"
                                        maxlength="9"
                                        inputmode="numeric"
                                        pattern="[0-9]*"
                                        placeholder="Ej: 12345678"
                                        class="w-full" />
                                </div>
                                <div class="col-span-3 sm:col-span-3">
                                    <p-button
                                        label="Buscar"
                                        icon="pi pi-search"
                                        severity="primary"
                                        [loading]="buscando"
                                        styleClass="w-full"
                                        (onClick)="buscarVisitante()" />
                                </div>
                            </div>
                            <div class="flex items-center justify-between text-xs text-muted-color mt-2">
                                <span>Acepta de 1 a 9 dígitos numéricos</span>
                                <button *ngIf="busquedaRealizada" (click)="limpiarFormularioVisitante()" class="text-primary hover:underline cursor-pointer bg-transparent border-none p-0">
                                    Limpiar búsqueda
                                </button>
                            </div>
                        </div>

                        <!-- Formulario de Datos Personales del Solicitante -->
                        <div class="grid grid-cols-12 gap-3">
                            <!-- 1.a y 1.b: Nacionalidad y Cédula en el mismo row/grid -->
                            <div class="col-span-12 sm:col-span-4">
                                <label class="block text-sm font-medium mb-1">
                                    Nacionalidad <span class="text-red-500 font-bold">*</span>
                                </label>
                                <p-select
                                    [options]="opcionesNacionalidad"
                                    optionLabel="label"
                                    optionValue="value"
                                    formControlName="snacionalidad"
                                    placeholder="Nac."
                                    styleClass="w-full" />
                                <small *ngIf="solicitudForm.get('snacionalidad')?.invalid && (solicitudForm.get('snacionalidad')?.touched || submitted)" class="text-red-500 block mt-1">
                                    Obligatorio.
                                </small>
                            </div>

                            <div class="col-span-12 sm:col-span-8">
                                <label class="block text-sm font-medium mb-1">
                                    Número de Cédula <span class="text-red-500 font-bold">*</span>
                                    <span class="text-[11px] text-muted-color font-normal ml-1">(1 a 9 dígitos)</span>
                                </label>
                                <input
                                    pInputText
                                    type="text"
                                    formControlName="ncedulaIdent"
                                    (input)="onNumeroDocumentoInput($event)"
                                    (keydown)="onKeyDownNumero($event)"
                                    maxlength="9"
                                    inputmode="numeric"
                                    pattern="[0-9]*"
                                    placeholder="Ej: 12345678"
                                    class="w-full"
                                    [ngClass]="{'ng-invalid ng-dirty': solicitudForm.get('ncedulaIdent')?.invalid && (solicitudForm.get('ncedulaIdent')?.touched || submitted)}" />
                                <small *ngIf="solicitudForm.get('ncedulaIdent')?.hasError('required') && (solicitudForm.get('ncedulaIdent')?.touched || submitted)" class="text-red-500 block mt-1">
                                    La cédula es obligatoria.
                                </small>
                                <small *ngIf="solicitudForm.get('ncedulaIdent')?.hasError('pattern') && (solicitudForm.get('ncedulaIdent')?.touched || submitted)" class="text-red-500 block mt-1">
                                    Debe contener entre 1 y 9 dígitos numéricos únicamente.
                                </small>
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Primer Nombre <span class="text-red-500 font-bold">*</span></label>
                                <input
                                    pInputText
                                    type="text"
                                    formControlName="sprimerNombre"
                                    placeholder="Primer Nombre"
                                    class="w-full"
                                    [ngClass]="{'ng-invalid ng-dirty': solicitudForm.get('sprimerNombre')?.invalid && (solicitudForm.get('sprimerNombre')?.touched || submitted)}" />
                                <small *ngIf="solicitudForm.get('sprimerNombre')?.invalid && (solicitudForm.get('sprimerNombre')?.touched || submitted)" class="text-red-500 block mt-1">
                                    Nombre obligatorio.
                                </small>
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Segundo Nombre</label>
                                <input
                                    pInputText
                                    type="text"
                                    formControlName="ssegundoNombre"
                                    placeholder="Segundo Nombre"
                                    class="w-full" />
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Primer Apellido <span class="text-red-500 font-bold">*</span></label>
                                <input
                                    pInputText
                                    type="text"
                                    formControlName="sprimerApellido"
                                    placeholder="Primer Apellido"
                                    class="w-full"
                                    [ngClass]="{'ng-invalid ng-dirty': solicitudForm.get('sprimerApellido')?.invalid && (solicitudForm.get('sprimerApellido')?.touched || submitted)}" />
                                <small *ngIf="solicitudForm.get('sprimerApellido')?.invalid && (solicitudForm.get('sprimerApellido')?.touched || submitted)" class="text-red-500 block mt-1">
                                    Apellido obligatorio.
                                </small>
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Segundo Apellido</label>
                                <input
                                    pInputText
                                    type="text"
                                    formControlName="ssegundoApellido"
                                    placeholder="Segundo Apellido"
                                    class="w-full" />
                            </div>

                            <div class="col-span-12">
                                <label for="telefono" class="block text-sm font-medium mb-1">Número telefónico <span class="text-muted-color font-normal">(opcional)</span></label>
                                <input
                                    id="telefono"
                                    pInputText
                                    type="tel"
                                    formControlName="telefono"
                                    (input)="onTelefonoInput($event)"
                                    maxlength="11"
                                    inputmode="numeric"
                                    pattern="[0-9]*"
                                    placeholder="Ej: 04121234567"
                                    class="w-full" />
                                <small class="text-muted-color block mt-1">Ingrese solo dígitos, hasta 11 caracteres.</small>
                            </div>

                        </div>
                    </div>

                    <!-- Banner de información de visitante existente -->
                    <div *ngIf="visitanteEncontrado" class="mt-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <i class="pi pi-check-circle text-emerald-600 dark:text-emerald-400 text-lg"></i>
                            <div>
                                <span class="text-xs font-semibold text-emerald-800 dark:text-emerald-200 block">{{ visitanteEncontrado.nombreCompleto }}</span>
                                <span class="text-xs text-emerald-700 dark:text-emerald-300">
                                    Cédula: <strong>{{ visitanteEncontrado.documento || (visitanteEncontrado.snacionalidad + '-' + visitanteEncontrado.ncedulaIdent) }}</strong>
                                    · Los datos personales no se pueden modificar mientras este registro esté seleccionado.
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Paso 2: Datos de la Visita, Sala y Emisión del Turno -->
            <div class="col-span-12 lg:col-span-6">
                <div class="card h-full flex flex-col justify-between" [formGroup]="solicitudForm">
                    <div>
                        <div class="flex items-center gap-2 border-b border-surface-200 dark:border-surface-700 pb-3 mb-4">
                            <span class="bg-primary/10 text-primary font-bold rounded-full w-8 h-8 flex items-center justify-center text-sm">2</span>
                            <h2 class="text-lg font-semibold text-surface-900 dark:text-surface-0 m-0">Destino y Asignación de Solicitud</h2>
                        </div>

                        <div class="grid grid-cols-12 gap-4">
                            <!-- Selección de Sala (GET /Salas) -->
                            <div class="col-span-12">
                                <label class="block text-sm font-medium mb-1">
                                    <i class="pi pi-building mr-1 text-primary"></i> Sala de Atención <span class="text-red-500 font-bold">*</span>
                                </label>
                                <p-select
                                    [options]="salasDisponibles"
                                    optionLabel="snombre"
                                    optionValue="idSala"
                                    formControlName="salaId"
                                    (onChange)="onSalaCambiada()"
                                    placeholder="Seleccione la sala de atención"
                                    styleClass="w-full" />
                                <small *ngIf="solicitudForm.get('salaId')?.invalid && (solicitudForm.get('salaId')?.touched || submitted)" class="text-red-500 block mt-1">
                                    Debe seleccionar la sala de atención.
                                </small>
                            </div>

                            <!-- Tipo de Atención (GET /TiposAtencion) -->
                            <div class="col-span-12">
                                <label class="block text-sm font-medium mb-1">
                                    <i class="pi pi-compass mr-1 text-primary"></i> Motivo / Tipo de Atención <span class="text-red-500 font-bold">*</span>
                                </label>
                                <p-select
                                    [options]="tiposAtencionFiltrados"
                                    optionLabel="snombre"
                                    optionValue="idTipoAtencion"
                                    formControlName="tipoAtencionId"
                                    placeholder="Seleccione el tipo de trámite / atención"
                                    styleClass="w-full" />
                                <small *ngIf="solicitudForm.get('tipoAtencionId')?.invalid && (solicitudForm.get('tipoAtencionId')?.touched || submitted)" class="text-red-500 block mt-1">
                                    Debe seleccionar el tipo de atención.
                                </small>
                            </div>

                            <!-- Prioridad / Atención Preferencial -->
                            <div class="col-span-12">
                                <div class="flex items-center gap-2 p-3 bg-surface-50 dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700">
                                    <p-checkbox
                                        formControlName="prioridad"
                                        [binary]="true"
                                        inputId="prioridadCheck" />
                                    <label for="prioridadCheck" class="text-sm font-medium cursor-pointer">
                                        ¿Atención Prioritaria / Preferencial? (Adulto mayor, discapacidad, embarazo)
                                    </label>
                                </div>
                            </div>

                            <!-- 1.c: Campo existente "si posee algo de valor" -> bingresoEquipo & sserialEquipo en PgVisitaCreateDto -->
                            <div class="col-span-12">
                                <div class="flex flex-col gap-3 p-3 bg-surface-50 dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700">
                                    <div class="flex items-center gap-2">
                                        <p-checkbox
                                            formControlName="bingresoEquipo"
                                            [binary]="true"
                                            inputId="equipoCheck" />
                                        <label for="equipoCheck" class="text-sm font-medium cursor-pointer">
                                            ¿Ingresa con laptop o equipo de valor?
                                        </label>
                                    </div>

                                    <!-- Campo serial del equipo si está marcado -->
                                    <div *ngIf="solicitudForm.get('bingresoEquipo')?.value" class="mt-2 animate-fadein">
                                        <label class="block text-sm font-medium mb-1">
                                            Serial o Descripción del Equipo / Objeto de Valor <span class="text-red-500 font-bold">*</span>
                                        </label>
                                        <input
                                            pInputText
                                            type="text"
                                            formControlName="sserialEquipo"
                                            placeholder="Ej: Laptop Dell Serial #CN-0T489-724..."
                                            class="w-full" />
                                    </div>
                                </div>
                            </div>

                            <!-- Observaciones de la Visita -->
                            <div class="col-span-12">
                                <label class="block text-sm font-medium mb-1">Observaciones / Notas de Recepción</label>
                                <textarea
                                    pTextarea
                                    rows="3"
                                    formControlName="observaciones"
                                    placeholder="Notas de recepción, número de expediente, recaudos presentados..."
                                    class="w-full"></textarea>
                            </div>
                        </div>
                    </div>

                    <!-- Botón de Envío al Backend SGVTI -->
                    <div class="border-t border-surface-200 dark:border-surface-700 pt-5 mt-5">
                        <div class="flex flex-col sm:flex-row gap-3 justify-end items-center">
                            <p-button
                                label="Limpiar"
                                icon="pi pi-trash"
                                severity="secondary"
                                [text]="true"
                                (onClick)="limpiarTodo()" />

                            <p-button
                                label="Emitir Solicitud / Turno"
                                icon="pi pi-check-circle"
                                severity="primary"
                                size="large"
                                [loading]="guardando"
                                (onClick)="registrarTurno()"
                                styleClass="w-full sm:w-auto font-bold shadow-md" />
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- 
            Ticket de Comprobante: OCULTO al generar nueva solicitud mediante flag *ngIf="mostrarTicketAlCrear" (false por defecto)
            El componente y su código se mantienen intactos según las restricciones.
        -->
        <app-sgvti-ticket-dialog
            *ngIf="mostrarTicketAlCrear"
            [(visible)]="modalTicketVisible"
            [turno]="turnoGenerado"
            (nuevaSolicitud)="onNuevaSolicitudDesdeModal()" />
    `
})
export class SgvtiNuevaSolicitudComponent implements OnInit {
    busquedaNacionalidad: string = 'V';
    busquedaCedula: string = '';
    busquedaRealizada: boolean = false;
    buscando: boolean = false;
    visitanteEncontrado: PgVisitanteResponseDto | null = null;
    submitted: boolean = false;
    guardando: boolean = false;

    // Flag para condicionar la visualización del ticket al crear (OCULTO por requerimiento 1.d)
    mostrarTicketAlCrear: boolean = false;
    modalTicketVisible: boolean = false;
    turnoGenerado: PgTurnoResponseDto | null = null;

    // 1.b: Selector de nacionalidad con opciones 'V', 'E', 'J' (conforme al backend SGVTI)
    opcionesNacionalidad: OpcionNacionalidad[] = [
        { label: 'V', value: 'V' },
        { label: 'E', value: 'E' },
        { label: 'J', value: 'J' }
    ];

    salasDisponibles: PgSalaResponseDto[] = [];
    tiposAtencionDisponibles: PgTipoAtencionResponseDto[] = [];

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
        public sgvtiService: SgvtiService,
        public authService: AuthService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {
        this.cargarCatalogos();
    }

    cargarCatalogos(): void {
        this.sgvtiService.cargarSalas(true).subscribe(salas => {
            this.salasDisponibles = salas;
            if (salas.length > 0 && !this.solicitudForm.get('salaId')?.value) {
                this.solicitudForm.patchValue({ salaId: salas[0].idSala });
            }
        });

        this.sgvtiService.cargarTiposAtencion(true).subscribe(tipos => {
            this.tiposAtencionDisponibles = tipos;
            if (tipos.length > 0 && !this.solicitudForm.get('tipoAtencionId')?.value) {
                this.solicitudForm.patchValue({ tipoAtencionId: tipos[0].idTipoAtencion });
            }
        });
    }

    get tiposAtencionFiltrados(): PgTipoAtencionResponseDto[] {
        const salaSeleccionada = this.solicitudForm.get('salaId')?.value;
        if (!salaSeleccionada) return this.tiposAtencionDisponibles;

        const porSala = this.tiposAtencionDisponibles.filter(t => t.salaId === salaSeleccionada || !t.salaId);
        return porSala.length > 0 ? porSala : this.tiposAtencionDisponibles;
    }

    onSalaCambiada(): void {
        const opciones = this.tiposAtencionFiltrados;
        const actual = this.solicitudForm.get('tipoAtencionId')?.value;
        if (opciones.length > 0 && (!actual || !opciones.some(o => o.idTipoAtencion === actual))) {
            this.solicitudForm.patchValue({ tipoAtencionId: opciones[0].idTipoAtencion });
        }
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
     * Consume GET /Visitantes/cedula/{nacionalidad}/{cedula}
     */
    buscarVisitante(): void {
        const cedulaNum = parseInt(this.busquedaCedula.replace(/\D/g, ''), 10);
        if (!cedulaNum || isNaN(cedulaNum)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Cédula Requerida',
                detail: 'Ingrese un número de cédula válido (1 a 9 dígitos).'
            });
            return;
        }

        this.buscando = true;
        this.sgvtiService.buscarVisitantePorCedula(this.busquedaNacionalidad, cedulaNum).subscribe({
            next: (visitante) => {
                this.buscando = false;
                this.busquedaRealizada = true;

                if (visitante) {
                    this.visitanteEncontrado = visitante;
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
                } else {
                    this.visitanteEncontrado = null;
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
                        severity: 'info',
                        summary: 'Nuevo Registro',
                        detail: 'El solicitante no se encuentra registrado. Complete los datos para emitir la solicitud.'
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

    limpiarFormularioVisitante(): void {
        this.busquedaCedula = '';
        this.busquedaRealizada = false;
        this.visitanteEncontrado = null;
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

    private establecerDatosVisitanteBloqueados(bloqueados: boolean): void {
        const campos = [
            'snacionalidad',
            'ncedulaIdent',
            'sprimerNombre',
            'ssegundoNombre',
            'sprimerApellido',
            'ssegundoApellido',
            'telefono'
        ];

        for (const campo of campos) {
            const control = this.solicitudForm.get(campo);
            if (bloqueados) {
                control?.disable({ emitEvent: false });
            } else {
                control?.enable({ emitEvent: false });
            }
        }
    }

    limpiarTodo(): void {
        this.limpiarFormularioVisitante();
        this.submitted = false;
        this.solicitudForm.reset({
            snacionalidad: 'V',
            ncedulaIdent: '',
            sprimerNombre: '',
            ssegundoNombre: '',
            sprimerApellido: '',
            ssegundoApellido: '',
            telefono: '',
            salaId: this.salasDisponibles.length > 0 ? this.salasDisponibles[0].idSala : null,
            tipoAtencionId: this.tiposAtencionDisponibles.length > 0 ? this.tiposAtencionDisponibles[0].idTipoAtencion : null,
            prioridad: false,
            bingresoEquipo: false,
            sserialEquipo: '',
            observaciones: ''
        });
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
                    summary: 'Cédula Inválida',
                    detail: 'La cédula debe contener entre 1 y 9 dígitos numéricos.'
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
            : this.sgvtiService.crearVisitante({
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
                return this.sgvtiService.crearVisita(visitaDto);
            }),
            // Paso 3: Registrar Turno (POST /Turnos)
            switchMap((visita: PgVisitaResponseDto) => {
                const turnoDto: PgTurnoCreateDto = {
                    visitaId: visita.idVisita!,
                    salaId: salaId,
                    sprioridad: raw.prioridad ? 'Prioritario' : 'Normal',
                    funcionarioId: receptorId
                };
                return this.sgvtiService.crearTurno(turnoDto);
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
