import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { ConfirmationService, MessageService } from 'primeng/api';
import { SgvtiService } from '../services/sgvti.service';
import { VisitanteResponseDto, VisitanteCreateDto, VisitanteUpdateDto } from '../models/sgvti.models';

@Component({
    selector: 'app-sgvti-visitantes',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        RouterModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        TagModule,
        DialogModule
    ],
    template: `
        <div class="card">
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <i class="pi pi-address-book text-primary text-2xl"></i>
                        <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Directorio de Visitantes</h1>
                    </div>
                    <p class="text-muted-color m-0 text-sm">
                        Conectado a la base de datos de 172.17.1.83. Registro y control histórico de ciudadanos.
                    </p>
                </div>
                <div class="flex gap-2">
                    <p-button 
                        label="Nuevo Visitante" 
                        icon="pi pi-user-plus" 
                        severity="primary" 
                        (onClick)="abrirModalNuevo()" />
                    <p-button 
                        label="Refrescar" 
                        icon="pi pi-refresh" 
                        severity="secondary" 
                        [outlined]="true"
                        (onClick)="sgvtiService.cargarVisitantes()" />
                </div>
            </div>

            <p-table 
                #dt 
                [value]="sgvtiService.visitantes()" 
                [paginator]="true" 
                [rows]="10" 
                [rowsPerPageOptions]="[10, 25, 50]"
                [globalFilterFields]="['documento', 'nombres', 'apellidos', 'nombreCompleto', 'telefono', 'correoElectronico']"
                responsiveLayout="scroll"
                styleClass="p-datatable-striped">
                
                <ng-template #caption>
                    <div class="flex items-center justify-between flex-wrap gap-3">
                        <span class="text-lg font-semibold text-surface-900 dark:text-surface-0">
                            Visitantes Registrados ({{ sgvtiService.visitantes().length }})
                        </span>
                        <div class="flex items-center gap-2">
                            <p-iconfield>
                                <p-inputicon styleClass="pi pi-search" />
                                <input 
                                    pInputText 
                                    type="text" 
                                    (input)="onGlobalFilter(dt, $event)" 
                                    placeholder="Buscar cédula, nombre..." 
                                    class="w-64" />
                            </p-iconfield>
                            <p-button 
                                icon="pi pi-file-excel" 
                                severity="secondary" 
                                [outlined]="true" 
                                (onClick)="dt.exportCSV()" 
                                pTooltip="Exportar a CSV" />
                        </div>
                    </div>
                </ng-template>

                <ng-template #header>
                    <tr>
                        <th pSortableColumn="documento" style="min-width: 10rem">
                            Documento <p-sortIcon field="documento" />
                        </th>
                        <th pSortableColumn="nombreCompleto" style="min-width: 15rem">
                            Nombre Completo <p-sortIcon field="nombreCompleto" />
                        </th>
                        <th style="min-width: 12rem">Contacto</th>
                        <th pSortableColumn="totalTurnos" style="min-width: 8rem; text-align: center">
                            Turnos <p-sortIcon field="totalTurnos" />
                        </th>
                        <th pSortableColumn="fechaCreacion" style="min-width: 10rem">
                            Fecha Registro <p-sortIcon field="fechaCreacion" />
                        </th>
                        <th style="min-width: 10rem; text-align: center">Acciones</th>
                    </tr>
                </ng-template>

                <ng-template #body let-v>
                    <tr>
                        <td>
                            <div class="font-mono font-bold text-surface-900 dark:text-surface-0">{{ v.documento }}</div>
                            <div class="text-xs text-muted-color">ID #{{ v.id }}</div>
                        </td>
                        <td>
                            <div class="font-semibold text-surface-900 dark:text-surface-0">{{ v.nombreCompleto }}</div>
                        </td>
                        <td>
                            <div class="text-xs font-medium text-surface-800 dark:text-surface-200" *ngIf="v.telefono">
                                <i class="pi pi-phone text-[10px] mr-1"></i>{{ v.telefono }}
                            </div>
                            <div class="text-xs text-muted-color" *ngIf="v.correoElectronico">
                                <i class="pi pi-envelope text-[10px] mr-1"></i>{{ v.correoElectronico }}
                            </div>
                            <span *ngIf="!v.telefono && !v.correoElectronico" class="text-xs text-muted-color italic">Sin datos de contacto</span>
                        </td>
                        <td class="text-center">
                            <span class="inline-flex items-center justify-center font-bold text-xs bg-primary/10 text-primary px-2.5 py-1 rounded-full">
                                {{ v.totalTurnos }}
                            </span>
                        </td>
                        <td>
                            <span class="text-xs text-muted-color">{{ v.fechaCreacion | date:'dd/MM/yyyy HH:mm' }}</span>
                        </td>
                        <td class="text-center">
                            <div class="flex items-center justify-center gap-1">
                                <p-button 
                                    icon="pi pi-pencil" 
                                    severity="secondary" 
                                    size="small" 
                                    [outlined]="true"
                                    (onClick)="abrirModalEditar(v)" 
                                    pTooltip="Editar Datos" />
                                <p-button 
                                    icon="pi pi-ticket" 
                                    severity="primary" 
                                    size="small" 
                                    (onClick)="emitirTurnoPara(v)" 
                                    pTooltip="Emitir Turno" />
                                <p-button 
                                    icon="pi pi-trash" 
                                    severity="danger" 
                                    size="small" 
                                    [text]="true"
                                    (onClick)="confirmarEliminar(v)" 
                                    pTooltip="Eliminar" />
                            </div>
                        </td>
                    </tr>
                </ng-template>

                <ng-template #emptymessage>
                    <tr>
                        <td colspan="6" class="text-center p-6 text-muted-color">
                            No se encontraron visitantes en la base de datos.
                        </td>
                    </tr>
                </ng-template>
            </p-table>
        </div>

        <!-- Diálogo para Crear / Editar Visitante -->
        <p-dialog 
            [(visible)]="modalVisible" 
            [modal]="true" 
            [style]="{ width: '480px', maxWidth: '95vw' }"
            [header]="esEdicion ? 'Editar Visitante' : 'Nuevo Visitante'"
            [draggable]="false">
            
            <div class="grid grid-cols-12 gap-3 pt-2">
                <div class="col-span-12" *ngIf="!esEdicion">
                    <label class="block text-sm font-medium mb-1">Cédula / Documento *</label>
                    <input 
                        pInputText 
                        type="text" 
                        [(ngModel)]="form.documento" 
                        placeholder="V-18452136" 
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

            <ng-template #footer>
                <div class="flex justify-end gap-2 pt-3">
                    <p-button 
                        label="Cancelar" 
                        icon="pi pi-times" 
                        severity="secondary" 
                        [text]="true" 
                        (onClick)="modalVisible = false" />
                    <p-button 
                        [label]="esEdicion ? 'Actualizar' : 'Guardar en BD'" 
                        icon="pi pi-check" 
                        severity="primary" 
                        [loading]="guardando"
                        (onClick)="guardarVisitante()" />
                </div>
            </ng-template>
        </p-dialog>
    `
})
export class SgvtiVisitantesComponent implements OnInit {
    modalVisible: boolean = false;
    esEdicion: boolean = false;
    visitanteActualId: number = 0;
    guardando: boolean = false;

    form = {
        documento: '',
        nombres: '',
        apellidos: '',
        telefono: '',
        correoElectronico: ''
    };

    constructor(
        public sgvtiService: SgvtiService,
        private messageService: MessageService,
        private confirmationService: ConfirmationService,
        private router: Router
    ) {}

    ngOnInit(): void {
        this.sgvtiService.cargarVisitantes();
    }

    onGlobalFilter(table: any, event: Event): void {
        table.filterGlobal((event.target as HTMLInputElement).value, 'contains');
    }

    abrirModalNuevo(): void {
        this.esEdicion = false;
        this.visitanteActualId = 0;
        this.form = {
            documento: '',
            nombres: '',
            apellidos: '',
            telefono: '',
            correoElectronico: ''
        };
        this.modalVisible = true;
    }

    abrirModalEditar(v: VisitanteResponseDto): void {
        this.esEdicion = true;
        this.visitanteActualId = v.id;
        this.form = {
            documento: v.documento,
            nombres: v.nombres,
            apellidos: v.apellidos,
            telefono: v.telefono || '',
            correoElectronico: v.correoElectronico || ''
        };
        this.modalVisible = true;
    }

    guardarVisitante(): void {
        if (!this.form.nombres.trim() || !this.form.apellidos.trim()) {
            this.messageService.add({ severity: 'error', summary: 'Campos requeridos', detail: 'Debe ingresar nombres y apellidos.' });
            return;
        }

        this.guardando = true;

        if (this.esEdicion) {
            const dto: VisitanteUpdateDto = {
                nombres: this.form.nombres.trim(),
                apellidos: this.form.apellidos.trim(),
                telefono: this.form.telefono.trim() || null,
                correoElectronico: this.form.correoElectronico.trim() || null
            };

            this.sgvtiService.actualizarVisitante(this.visitanteActualId, dto).subscribe({
                next: () => {
                    this.guardando = false;
                    this.modalVisible = false;
                    this.messageService.add({ severity: 'success', summary: 'Actualizado', detail: 'Datos del visitante actualizados en el servidor.' });
                },
                error: (err) => {
                    this.guardando = false;
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo actualizar el visitante.' });
                }
            });
        } else {
            if (!this.form.documento.trim()) {
                this.messageService.add({ severity: 'error', summary: 'Campos requeridos', detail: 'Debe ingresar el documento del visitante.' });
                this.guardando = false;
                return;
            }

            const dto: VisitanteCreateDto = {
                documento: this.form.documento.trim(),
                nombres: this.form.nombres.trim(),
                apellidos: this.form.apellidos.trim(),
                telefono: this.form.telefono.trim() || null,
                correoElectronico: this.form.correoElectronico.trim() || null
            };

            this.sgvtiService.crearVisitante(dto).subscribe({
                next: () => {
                    this.guardando = false;
                    this.modalVisible = false;
                    this.messageService.add({ severity: 'success', summary: 'Registrado', detail: 'Visitante creado exitosamente en la base de datos.' });
                },
                error: (err) => {
                    this.guardando = false;
                    const msg = err.error?.message || 'Error al crear el visitante.';
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: msg });
                }
            });
        }
    }

    confirmarEliminar(v: VisitanteResponseDto): void {
        this.confirmationService.confirm({
            message: `¿Está seguro de que desea eliminar al visitante ${v.nombreCompleto} (${v.documento})?`,
            header: 'Eliminar Visitante',
            icon: 'pi pi-trash',
            acceptLabel: 'Sí, Eliminar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-danger',
            accept: () => {
                this.sgvtiService.eliminarVisitante(v.id).subscribe({
                    next: () => {
                        this.messageService.add({ severity: 'success', summary: 'Eliminado', detail: 'Visitante eliminado de la base de datos.' });
                    },
                    error: () => {
                        this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo eliminar el visitante.' });
                    }
                });
            }
        });
    }

    emitirTurnoPara(v: VisitanteResponseDto): void {
        this.router.navigate(['/sgvti/solicitudes/nueva']);
    }
}
