import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { PgTurnoResponseDto } from '@/core/models/turno.model';

interface PuenteEscritorio {
    esEscritorio?: boolean;
    imprimir?: () => Promise<boolean>;
}

@Component({
    selector: 'app-sgvti-ticket-dialog',
    standalone: true,
    imports: [CommonModule, DialogModule, ButtonModule],
    templateUrl: './ticket-dialog.component.html'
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
        return (
            this.turno?.dfechaCreadoEn ||
            this.turno?.dfechaCreacion ||
            this.turno?.fechaCreacion ||
            this.ahoraCaracasNaive()
        );
    }

    /**
     * Respaldo: hora de pared de Caracas en formato naive (sin zona), para que
     * el pipe de Angular muestre exactamente los dígitos venezolanos.
     */
    private ahoraCaracasNaive(): string {
        const partes = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Caracas',
            hourCycle: 'h23',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        }).formatToParts(new Date());

        const valor = (tipo: string): string =>
            partes.find(parte => parte.type === tipo)?.value || '';

        return `${valor('year')}-${valor('month')}-${valor('day')}T${valor('hour')}:${valor('minute')}:${valor('second')}`;
    }

    onClose(): void {
        this.visible = false;
        this.visibleChange.emit(false);
    }

    onNueva(): void {
        this.onClose();
        this.nuevaSolicitud.emit();
    }

    async imprimirComprobante(): Promise<void> {
        // En la app de escritorio (Electron) se imprime directo en la impresora predeterminada.
        const puente = (window as unknown as { sgvtiDesktop?: PuenteEscritorio }).sgvtiDesktop;

        if (puente?.imprimir) {
            const impreso = await puente.imprimir();
            if (impreso) {
                return;
            }
        }

        window.print();
    }
}
