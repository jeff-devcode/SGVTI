import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { CheckboxModule } from 'primeng/checkbox';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';
import { SgvtiService } from '../services/sgvti.service';
import { VisitanteResponseDto, TurnoResponseDto, TurnoCreateDto } from '../models/sgvti.models';
import { SgvtiTicketDialogComponent } from '../components/ticket-dialog/ticket-dialog.component';

@Component({
    selector: 'app-sgvti-nueva-solicitud',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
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
                                <i class="pi pi-ticket text-primary text-2xl"></i>
                                <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Recepción y Emisión de Turnos</h1>
                            </div>
                            <p class="text-muted-color m-0 text-sm">
                                Conectado en tiempo real a la API del servidor (Host: 172.17.1.83). Busque al visitante o regístrelo para emitir su turno.
                            </p>
                        </div>
                        <div class="flex gap-2">
                            <p-button 
                                label="Control de Turnos" 
                                icon="pi pi-list" 
                                severity="secondary" 
                                [outlined]="true" 
                                routerLink="/sgvti/solicitudes" />
                            <p-button 
                                label="Monitor de Turnos (TV)" 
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
                <div class="card h-full flex flex-col justify-between">
                    <div>
                        <div class="flex items-center justify-between border-b border-surface-200 dark:border-surface-700 pb-3 mb-4">
                            <div class="flex items-center gap-2">
                                <span class="bg-primary/10 text-primary font-bold rounded-full w-8 h-8 flex items-center justify-center text-sm">1</span>
                                <h2 class="text-lg font-semibold text-surface-900 dark:text-surface-0 m-0">Datos del Visitante</h2>
                            </div>
                            <p-tag *ngIf="visitanteEncontrado" value="Registrado en BD" severity="success" icon="pi pi-check" />
                            <p-tag *ngIf="busquedaRealizada && !visitanteEncontrado" value="Nuevo Registro" severity="info" icon="pi pi-user-plus" />
                        </div>

                        <!-- Barra de Búsqueda de Cédula/Documento -->
                        <div class="mb-5 bg-surface-50 dark:bg-surface-800/50 p-4 rounded-xl border border-surface-200 dark:border-surface-700">
                            <label class="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-2">
                                <i class="pi pi-search mr-1"></i> Buscar por Cédula / Documento en el servidor:
                            </label>
                            <div class="flex gap-2">
                                <input 
                                    pInputText 
                                    type="text" 
                                    [(ngModel)]="documentoBusqueda" 
                                    (keyup.enter)="buscarVisitante()"
                                    placeholder="Ej: V-18452136 o 10982736..." 
                                    class="w-full" />
                                <p-button 
                                    label="Buscar" 
                                    icon="pi pi-search" 
                                    severity="primary" 
                                    [loading]="buscando"
                                    (onClick)="buscarVisitante()" />
                            </div>
                            <div class="flex items-center justify-between text-xs text-muted-color mt-2">
                                <span>Ejemplos en BD: <code>V-18452136</code>, <code>V-22145896</code>, <code>V-15784963</code></span>
                                <button *ngIf="busquedaRealizada" (click)="limpiarFormularioVisitante()" class="text-primary hover:underline cursor-pointer bg-transparent border-none p-0">
                                    Limpiar búsqueda
                                </button>
                            </div>
                        </div>

                        <!-- Formulario de Datos Personales -->
                        <div class="grid grid-cols-12 gap-3">
                            <div class="col-span-12">
                                <label class="block text-sm font-medium mb-1">Cédula / Documento de Identidad *</label>
                                <input 
                                    pInputText 
                                    type="text" 
                                    [(ngModel)]="form.documento" 
                                    placeholder="V-12345678" 
                                    class="w-full" />
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Nombres *</label>
                                <input 
                                    pInputText 
                                    type="text" 
                                    [(ngModel)]="form.nombres" 
                                    placeholder="Nombres" 
                                    class="w-full" />
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Apellidos *</label>
                                <input 
                                    pInputText 
                                    type="text" 
                                    [(ngModel)]="form.apellidos" 
                                    placeholder="Apellidos" 
                                    class="w-full" />
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Teléfono</label>
                                <input 
                                    pInputText 
                                    type="text" 
                                    [(ngModel)]="form.telefono" 
                                    placeholder="0414-1234567" 
                                    class="w-full" />
                            </div>

                            <div class="col-span-12 sm:col-span-6">
                                <label class="block text-sm font-medium mb-1">Correo Electrónico</label>
                                <input 
                                    pInputText 
                                    type="email" 
                                    [(ngModel)]="form.correoElectronico" 
                                    placeholder="correo@ejemplo.com" 
                                    class="w-full" />
                            </div>
                        </div>
                    </div>

                    <!-- Banner de información de visitas previas -->
                    <div *ngIf="visitanteEncontrado" class="mt-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg p-3 flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <i class="pi pi-check-circle text-emerald-600 dark:text-emerald-400 text-lg"></i>
                            <div>
                                <span class="text-xs font-semibold text-emerald-800 dark:text-emerald-200 block">{{ visitanteEncontrado.nombreCompleto }}</span>
                                <span class="text-xs text-emerald-700 dark:text-emerald-300">ID #{{ visitanteEncontrado.id }} &bull; Total turnos previos: <strong>{{ visitanteEncontrado.totalTurnos }}</strong></span>
                            </div>
                        </div>
                        <span class="text-xs font-mono bg-white dark:bg-surface-800 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded border border-emerald-200">
                            ID: {{ visitanteEncontrado.id }}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Paso 2: Datos del Turno, Sala y Emisión -->
            <div class="col-span-12 lg:col-span-6">
                <div class="card h-full flex flex-col justify-between">
                    <div>
                        <div class="flex items-center gap-2 border-b border-surface-200 dark:border-surface-700 pb-3 mb-4">
                            <span class="bg-primary/10 text-primary font-bold rounded-full w-8 h-8 flex items-center justify-center text-sm">2</span>
                            <h2 class="text-lg font-semibold text-surface-900 dark:text-surface-0 m-0">Destino y Asignación de Turno</h2>
                        </div>

                        <div class="grid grid-cols-12 gap-4">
                            <!-- Selección de Sala -->
                            <div class="col-span-12">
                                <label class="block text-sm font-medium mb-1">
                                    <i class="pi pi-building mr-1 text-primary"></i> Sala de Atención *
                                </label>
                                <p-select 
                                    [options]="salasDisponibles" 
                                    [(ngModel)]="form.sala" 
                                    placeholder="Seleccione la sala" 
                                    class="w-full" />
                            </div>

                            <!-- Motivo de la Visita -->
                            <div class="col-span-12">
                                <label class="block text-sm font-medium mb-1">
                                    <i class="pi pi-compass mr-1 text-primary"></i> Motivo del Trámite / Visita *
                                </label>
                                <p-select 
                                    [options]="motivosVisita" 
                                    [(ngModel)]="form.motivoVisita" 
                                    placeholder="Seleccione el motivo" 
                                    class="w-full" />
                            </div>

                            <!-- Prioridad / Atención Preferencial -->
                            <div class="col-span-12">
                                <div class="flex items-center gap-2 p-3 bg-surface-50 dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700">
                                    <p-checkbox 
                                        [(ngModel)]="form.prioridad" 
                                        [binary]="true" 
                                        inputId="prioridadCheck" />
                                    <label for="prioridadCheck" class="text-sm font-medium cursor-pointer">
                                        ¿Atención Prioritaria / Preferencial? (Adulto mayor, discapacidad, embarazo)
                                    </label>
                                </div>
                            </div>

                            <!-- Observaciones -->
                            <div class="col-span-12">
                                <label class="block text-sm font-medium mb-1">Observaciones / Notas de Recepción</label>
                                <textarea 
                                    pTextarea 
                                    rows="3" 
                                    [(ngModel)]="form.observaciones" 
                                    placeholder="Notas de recepción, número de expediente, recaudos presentados..." 
                                    class="w-full"></textarea>
                            </div>
                        </div>
                    </div>

                    <!-- Botón de Envío al Backend -->
                    <div class="border-t border-surface-200 dark:border-surface-700 pt-5 mt-5">
                        <div class="flex flex-col sm:flex-row gap-3 justify-end items-center">
                            <p-button 
                                label="Limpiar" 
                                icon="pi pi-trash" 
                                severity="secondary" 
                                [text]="true" 
                                (onClick)="limpiarTodo()" />
                            
                            <p-button 
                                label="Emitir Turno y Generar Ticket" 
                                icon="pi pi-ticket" 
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

        <!-- Modal de Ticket Generado con la data devuelta por la API -->
        <app-sgvti-ticket-dialog 
            [(visible)]="modalTicketVisible" 
            [turno]="turnoGenerado"
            (nuevaSolicitud)="onNuevaSolicitudDesdeModal()" />
    `
})
export class SgvtiNuevaSolicitudComponent implements OnInit {
    documentoBusqueda: string = '';
    busquedaRealizada: boolean = false;
    buscando: boolean = false;
    visitanteEncontrado: VisitanteResponseDto | null = null;

    salasDisponibles: string[] = [
        'Sala 01 - Asuntos Individuales',
        'Sala 02 - Reclamos',
        'Sala 03 - Asesoría Colectiva',
        'Sala TI - Servidores & Infraestructura',
        'Oficina de Recursos Humanos',
        'Auditorio Central'
    ];

    motivosVisita: string[] = [
        'Asesoría laboral y cálculo de prestaciones',
        'Reclamo por despido injustificado',
        'Audiencia de conciliación',
        'Soporte Técnico / Mantenimiento TI',
        'Entrega de Documentos y Correspondencia',
        'Entrevista y Gestión de Personal',
        'Auditoría y Revisión de Procesos',
        'Otro'
    ];

    form = {
        documento: '',
        nombres: '',
        apellidos: '',
        telefono: '',
        correoElectronico: '',
        sala: 'Sala 01 - Asuntos Individuales',
        motivoVisita: 'Asesoría laboral y cálculo de prestaciones',
        prioridad: false,
        observaciones: ''
    };

    guardando: boolean = false;
    modalTicketVisible: boolean = false;
    turnoGenerado: TurnoResponseDto | null = null;

    constructor(
        public sgvtiService: SgvtiService,
        private messageService: MessageService
    ) {}

    ngOnInit(): void {}

    buscarVisitante(): void {
        const doc = this.documentoBusqueda.trim();
        if (!doc) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Campo Requerido',
                detail: 'Ingrese un número de documento para buscar.'
            });
            return;
        }

        this.buscando = true;
        this.sgvtiService.buscarVisitantePorDocumento(doc).subscribe({
            next: (visitante) => {
                this.buscando = false;
                this.busquedaRealizada = true;

                if (visitante) {
                    this.visitanteEncontrado = visitante;
                    this.form.documento = visitante.documento;
                    this.form.nombres = visitante.nombres;
                    this.form.apellidos = visitante.apellidos;
                    this.form.telefono = visitante.telefono || '';
                    this.form.correoElectronico = visitante.correoElectronico || '';

                    this.messageService.add({
                        severity: 'success',
                        summary: '¡Visitante Encontrado!',
                        detail: `${visitante.nombreCompleto} (Turnos previos: ${visitante.totalTurnos})`
                    });
                } else {
                    this.visitanteEncontrado = null;
                    this.form.documento = doc;
                    this.messageService.add({
                        severity: 'info',
                        summary: 'Nuevo Visitante',
                        detail: 'El documento no está registrado. Complete los nombres para registrarlo en el sistema.'
                    });
                }
            },
            error: (err) => {
                this.buscando = false;
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error de Conexión',
                    detail: 'No se pudo conectar con el servidor en 172.17.1.83'
                });
            }
        });
    }

    limpiarFormularioVisitante(): void {
        this.documentoBusqueda = '';
        this.busquedaRealizada = false;
        this.visitanteEncontrado = null;
        this.form.documento = '';
        this.form.nombres = '';
        this.form.apellidos = '';
        this.form.telefono = '';
        this.form.correoElectronico = '';
    }

    limpiarTodo(): void {
        this.limpiarFormularioVisitante();
        this.form.sala = this.salasDisponibles[0];
        this.form.motivoVisita = this.motivosVisita[0];
        this.form.prioridad = false;
        this.form.observaciones = '';
    }

    registrarTurno(): void {
        if (!this.form.documento.trim()) {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Debe ingresar el documento del visitante.' });
            return;
        }
        if (!this.form.nombres.trim() || !this.form.apellidos.trim()) {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Debe ingresar nombres y apellidos.' });
            return;
        }
        if (!this.form.sala) {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Debe seleccionar una sala de atención.' });
            return;
        }
        if (!this.form.motivoVisita) {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Debe seleccionar el motivo de la visita.' });
            return;
        }

        const dto: TurnoCreateDto = {
            visitanteId: this.visitanteEncontrado ? this.visitanteEncontrado.id : null,
            documento: this.form.documento.trim(),
            nombres: this.form.nombres.trim(),
            apellidos: this.form.apellidos.trim(),
            telefono: this.form.telefono.trim() || null,
            correoElectronico: this.form.correoElectronico.trim() || null,
            sala: this.form.sala,
            motivoVisita: this.form.motivoVisita,
            prioridad: this.form.prioridad,
            observaciones: this.form.observaciones.trim() || null
        };

        this.guardando = true;
        this.sgvtiService.crearTurno(dto).subscribe({
            next: (turnoCreado) => {
                this.guardando = false;
                this.turnoGenerado = turnoCreado;
                this.modalTicketVisible = true;

                this.messageService.add({
                    severity: 'success',
                    summary: '¡Turno Emitido!',
                    detail: `Turno ${turnoCreado.codigo} generado para ${turnoCreado.nombreVisitante}`
                });
            },
            error: (err) => {
                this.guardando = false;
                console.error('Error al emitir turno:', err);
                const mensaje = err.error?.message || 'Error al emitir el turno en el servidor.';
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
