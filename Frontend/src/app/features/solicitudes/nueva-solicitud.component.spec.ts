import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';
import { AuthService } from '@/core/auth/auth.service';
import { SaimeService } from '@/core/services/saime.service';
import { SalasService } from '@/core/services/salas.service';
import { CatalogosService } from '@/core/services/catalogos.service';
import { TurnosService } from '@/core/services/turnos.service';
import { VisitantesService } from '@/core/services/visitantes.service';
import { SgvtiNuevaSolicitudComponent } from './nueva-solicitud.component';

describe('SgvtiNuevaSolicitudComponent', () => {
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [SgvtiNuevaSolicitudComponent],
            providers: [
                { provide: TurnosService, useValue: {} },
                { provide: VisitantesService, useValue: {} },
                { provide: SalasService, useValue: {} },
                { provide: CatalogosService, useValue: {} },
                { provide: AuthService, useValue: {} },
                { provide: SaimeService, useValue: {} },
                { provide: MessageService, useValue: {} }
            ]
        }).compileComponents();
    });

    it('shows only active motives configured for the selected room', () => {
        const fixture = TestBed.createComponent(SgvtiNuevaSolicitudComponent);
        const component = fixture.componentInstance;
        component.salasDisponibles = [
            { idSala: 1 },
            { idSala: 2 }
        ];
        component.motivosDisponibles = [
            { idTipoAtencion: 10, snombre: 'Reclamos', salaId: 1, benabled: true },
            { idTipoAtencion: 11, snombre: 'Inactivo', salaId: 1, benabled: false },
            { idTipoAtencion: 20, snombre: 'Otro motivo', salaId: 2, benabled: true }
        ];
        component.solicitudForm.patchValue({ salaId: 1 });

        expect(component.tiposAtencionFiltrados.map(motivo => motivo.idTipoAtencion)).toEqual([10]);

        component.solicitudForm.patchValue({ salaId: 2 });
        expect(component.tiposAtencionFiltrados.map(motivo => motivo.idTipoAtencion)).toEqual([20]);
    });

    it('requires priority for Calidad de Testigos only in Reclamo and restores the previous choice elsewhere', () => {
        const fixture = TestBed.createComponent(SgvtiNuevaSolicitudComponent);
        const component = fixture.componentInstance;
        component.salasDisponibles = [
            { idSala: 1, snombre: 'Reclamo' },
            { idSala: 2, snombre: 'Fuero' }
        ];
        component.motivosDisponibles = [
            { idTipoAtencion: 10, snombre: 'Calidad de Testigos', salaId: 1, benabled: true },
            { idTipoAtencion: 20, snombre: 'Calidad de Testigos', salaId: 2, benabled: true }
        ];
        component.solicitudForm.patchValue({ salaId: 1, tipoAtencionId: 10 });

        component.onTipoAtencionCambiado();
        expect(component.esPrioridadObligatoria).toBeTrue();
        expect(component.solicitudForm.get('prioridad')?.value).toBeTrue();

        component.solicitudForm.patchValue({ salaId: 2, tipoAtencionId: 20 });
        component.onSalaCambiada();
        expect(component.esPrioridadObligatoria).toBeFalse();
        expect(component.solicitudForm.get('prioridad')?.value).toBeFalse();
    });

    it('requires priority for motive ID 12 in Reclamo even if its name differs', () => {
        const fixture = TestBed.createComponent(SgvtiNuevaSolicitudComponent);
        const component = fixture.componentInstance;
        component.salasDisponibles = [{ idSala: 3, snombre: 'Reclamos' }];
        component.motivosDisponibles = [
            { idTipoAtencion: 12, snombre: 'Motivo actualizado', salaId: 3, benabled: true }
        ];
        component.solicitudForm.patchValue({ salaId: 3, tipoAtencionId: 12 });

        component.onTipoAtencionCambiado();

        expect(component.esPrioridadObligatoria).toBeTrue();
        expect(component.solicitudForm.get('prioridad')?.value).toBeTrue();
    });
});
