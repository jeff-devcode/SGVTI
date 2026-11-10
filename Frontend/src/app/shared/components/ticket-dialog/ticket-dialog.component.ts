import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { PgTurnoResponseDto } from '@/core/models/turno.model';

@Component({
    selector: 'app-sgvti-ticket-dialog',
    standalone: true,
    imports: [CommonModule, DialogModule, ButtonModule],
    template: `
        <p-dialog 
            [(visible)]="visible" 
            [modal]="true" 
            [closable]="true"
            [style]="{ width: '450px', maxWidth: '95vw' }"
            [draggable]="false"
            [resizable]="false"
            (onHide)="onClose()"
            header="Comprobante de Turno Oficial">
            
            <div *ngIf="turno" class="flex flex-col items-center">
                <!-- Contenedor Imprimible del Comprobante -->
                <div id="sgvti-printable-ticket" class="ticket-container w-full bg-surface-0 dark:bg-surface-900 border-2 border-dashed border-primary/40 rounded-xl p-6 text-center shadow-lg">
                    
                    <!-- Encabezado Institucional -->
                    <div class="border-b border-dashed border-surface-300 dark:border-surface-700 pb-3 mb-4">
                        <div class="flex items-center justify-center gap-2 mb-1">
                            <i class="pi pi-shield text-primary text-2xl"></i>
                            <span class="text-xl font-bold tracking-wider text-surface-900 dark:text-surface-0">SRCV</span>
                        </div>
                        <p class="text-xs uppercase tracking-widest text-muted-color m-0">Control de Solicitudes y Turnos</p>
                    </div>

                    <!-- Código de Turno Grande -->
                    <div class="my-4">
                        <span class="text-xs font-semibold uppercase text-muted-color block mb-1">Su Número de Turno</span>
                        <div class="ticket-number-badge font-mono text-4xl font-extrabold text-primary py-2 px-6 bg-primary/10 rounded-xl border-2 border-primary inline-block">
                            {{ codigoTurno }}
                        </div>
                        <div class="mt-2">
                            <span [ngClass]="{
                                'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300': !esPrioritario,
                                'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300': esPrioritario
                            }" class="text-xs font-medium px-3 py-1 rounded-full inline-block">
                                {{ esPrioritario ? 'Atención Preferencial / Prioritaria' : 'Atención General' }}
                            </span>
                        </div>
                    </div>

                    <!-- Datos del Turno -->
                    <div class="text-left text-sm space-y-2 py-3 border-y border-dashed border-surface-300 dark:border-surface-700 my-4">
                        <div class="flex justify-between">
                            <span class="text-muted-color">Ciudadano / Solicitante:</span>
                            <span class="font-semibold text-surface-900 dark:text-surface-0 text-right">{{ turno.nombreVisitante }}</span>
                        </div>
                        <div class="flex justify-between" *ngIf="turno.documentoVisitante">
                            <span class="text-muted-color">Documento:</span>
                            <span class="font-medium text-surface-800 dark:text-surface-100">{{ turno.documentoVisitante }}</span>
                        </div>
                        <div class="flex justify-between">
                            <span class="text-muted-color">Sala de Atención:</span>
                            <span class="font-semibold text-primary text-right">{{ nombreSala }}</span>
                        </div>
                        <div class="flex justify-between" *ngIf="motivoVisita">
                            <span class="text-muted-color">Trámite / Motivo:</span>
                            <span class="font-medium text-surface-800 dark:text-surface-100 text-right">{{ motivoVisita }}</span>
                        </div>
                        <div class="flex justify-between" *ngIf="nombreFuncionario">
                            <span class="text-muted-color">Funcionario:</span>
                            <span class="font-medium text-surface-800 dark:text-surface-100 text-right">{{ nombreFuncionario }}</span>
                        </div>
                        <div class="flex justify-between text-xs text-muted-color pt-1 border-t border-surface-200 dark:border-surface-800">
                            <span>Fecha de Registro:</span>
                            <span>{{ fechaRegistro | date:'dd/MM/yyyy HH:mm' }}</span>
                        </div>
                    </div>

                    <!-- Mensaje al pie -->
                    <p class="text-xs text-muted-color italic m-0 pt-2 border-t border-dashed border-surface-300 dark:border-surface-700">
                        Por favor tome asiento y permanezca atento al llamado en el monitor de sala.
                    </p>
                </div>
            </div>

            <!-- Footer / Acciones -->
            <ng-template #footer>
                <div class="flex justify-between items-center w-full no-print pt-2">
                    <p-button 
                        label="Cerrar" 
                        icon="pi pi-times" 
                        severity="secondary" 
                        [outlined]="true" 
                        (onClick)="onClose()" />
                    
                    <div class="flex gap-2">
                        <p-button 
                            *ngIf="showNuevaBtn" 
                            label="Nueva Solicitud" 
                            icon="pi pi-plus" 
                            severity="info" 
                            [outlined]="true"
                            (onClick)="onNueva()" />
                        <p-button 
                            label="Imprimir Comprobante" 
                            icon="pi pi-print" 
                            severity="primary" 
                            (onClick)="imprimirComprobante()" />
                    </div>
                </div>
            </ng-template>
        </p-dialog>
    `
})
export class SgvtiTicketDialogComponent {
    @Input() visible: boolean = false;
    @Input() turno: PgTurnoResponseDto | any = null;
    @Input() showNuevaBtn: boolean = true;

    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() nuevaSolicitud = new EventEmitter<void>();

    get codigoTurno(): string {
        return this.turno?.scodigo || this.turno?.codigo || (this.turno?.idTurno ? `#${this.turno.idTurno}` : 'T-000');
    }

    get esPrioritario(): boolean {
        return this.turno?.sprioridad === 'Prioritario' || !!this.turno?.prioridad;
    }

    get nombreSala(): string {
        return this.turno?.nombreSala || this.turno?.sala || (this.turno?.salaId ? `Sala ${this.turno.salaId}` : 'Recepción');
    }

    get motivoVisita(): string {
        return this.turno?.motivoVisita || this.turno?.nombreTipoAtencion || '';
    }

    get nombreFuncionario(): string {
        return this.turno?.nombreFuncionario || this.turno?.funcionario || '';
    }

    get fechaRegistro(): string {
        return this.turno?.dfechaCreadoEn || this.turno?.dfechaCreacion || this.turno?.fechaCreacion || new Date().toISOString();
    }

    onClose(): void {
        this.visible = false;
        this.visibleChange.emit(false);
    }

    onNueva(): void {
        this.onClose();
        this.nuevaSolicitud.emit();
    }

    imprimirComprobante(): void {
        window.print();
    }
}
