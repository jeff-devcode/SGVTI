import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';
import { CatalogosService } from '@/core/services/catalogos.service';
import { SalasService } from '@/core/services/salas.service';
import { TurnosService } from '@/core/services/turnos.service';
import { PgTipoAtencionResponseDto } from '@/core/models/tipo-atencion.model';
import { SgvtiSalasComponent } from './salas.component';

describe('SgvtiSalasComponent', () => {
    let component: SgvtiSalasComponent;
    let motivo: PgTipoAtencionResponseDto;
    let actualizarTipoAtencion: jasmine.Spy;
    let confirmation: jasmine.Spy;
    let confirmAction: (() => void) | undefined;

    beforeEach(async () => {
        motivo = {
            idTipoAtencion: 12,
            snombre: 'Nombre incorrecto',
            sdescripcion: 'Descripción',
            benabled: true,
            salaId: 1
        };
        actualizarTipoAtencion = jasmine.createSpy('actualizarTipoAtencion')
            .and.returnValue(of({ ...motivo, snombre: 'Nombre corregido', salaId: 2 }));
        confirmation = jasmine.createSpy('confirm').and.callFake((request: { accept?: () => void }) => {
            confirmAction = request.accept;
        });

        await TestBed.configureTestingModule({
            imports: [SgvtiSalasComponent],
            providers: [
                { provide: TurnosService, useValue: {} },
                {
                    provide: SalasService,
                    useValue: {
                        salas: signal([
                            { idSala: 1, snombre: 'Reclamos', benabled: true },
                            { idSala: 2, snombre: 'Fuero', benabled: true }
                        ])
                    }
                },
                {
                    provide: CatalogosService,
                    useValue: {
                        tiposAtencion: signal([motivo]),
                        actualizarTipoAtencion
                    }
                },
                { provide: MessageService, useValue: { add: jasmine.createSpy('add') } },
                { provide: ConfirmationService, useValue: { confirm: confirmation } }
            ]
        }).compileComponents();

        const fixture = TestBed.createComponent(SgvtiSalasComponent);
        component = fixture.componentInstance;
    });

    it('updates a motive with its corrected name and selected room', () => {
        component.editarMotivo(motivo);
        component.motivoNuevo = 'Nombre corregido';
        component.salaIdNueva = 2;
        component.guardarMotivo();

        expect(actualizarTipoAtencion).toHaveBeenCalledWith(12, jasmine.objectContaining({
            snombre: 'Nombre corregido',
            sdescripcion: 'Descripción',
            benabled: true,
            salaId: 2
        }));
    });

    it('confirms and disables a motive so it is excluded from new requests', () => {
        component.cambiarEstadoMotivo(motivo);
        expect(confirmation).toHaveBeenCalled();
        expect(confirmAction).toBeDefined();

        confirmAction?.();

        expect(actualizarTipoAtencion).toHaveBeenCalledWith(12, jasmine.objectContaining({
            snombre: 'Nombre incorrecto',
            sdescripcion: 'Descripción',
            benabled: false,
            salaId: 1
        }));
    });
});
