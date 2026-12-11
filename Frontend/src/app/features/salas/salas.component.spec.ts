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
    let crearSala: jasmine.Spy;
    let actualizarSala: jasmine.Spy;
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
        crearSala = jasmine.createSpy('crearSala')
            .and.returnValue(of({ idSala: 3, snombre: 'Nueva sala', benabled: true }));
        actualizarSala = jasmine.createSpy('actualizarSala')
            .and.returnValue(of({ idSala: 1, snombre: 'Reclamos', benabled: false }));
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
                            { idSala: 2, snombre: 'Fuero', benabled: true },
                            { idSala: 3, snombre: 'Otros', benabled: true }
                        ]),
                        crear: crearSala,
                        actualizar: actualizarSala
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

    it('creates a room with the trimmed name', () => {
        component.nuevaSala();
        component.salaForm = { snombre: '  Nueva sala  ', sdescripcion: '  Descripción  ' };
        component.guardarSala();

        expect(crearSala).toHaveBeenCalledWith({
            snombre: 'Nueva sala',
            sdescripcion: 'Descripción'
        });
    });

    it('does not create a room with a duplicated name', () => {
        component.nuevaSala();
        component.salaForm = { snombre: 'reclamos', sdescripcion: '' };
        component.guardarSala();

        expect(crearSala).not.toHaveBeenCalled();
    });

    it('confirms and disables an active room', () => {
        component.confirmarCambioEstadoSala({ idSala: 1, snombre: 'Reclamos', benabled: true });
        expect(confirmation).toHaveBeenCalled();
        expect(confirmAction).toBeDefined();

        confirmAction?.();

        expect(actualizarSala).toHaveBeenCalledWith(1, jasmine.objectContaining({
            snombre: 'Reclamos',
            benabled: false
        }));
    });

    it('keeps the system room protected from state changes', () => {
        component.confirmarCambioEstadoSala({ idSala: 3, snombre: 'Otros', benabled: true });

        expect(confirmation).not.toHaveBeenCalled();
        expect(actualizarSala).not.toHaveBeenCalled();
    });
});
