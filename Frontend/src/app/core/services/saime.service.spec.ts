import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { SaimeService } from './saime.service';
import { environment } from '../../../environments/environment';

describe('SaimeService', () => {
    let service: SaimeService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [SaimeService]
        });
        service = TestBed.inject(SaimeService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('consulta el endpoint del backend con letra y número de cédula', (done) => {
        service.buscarPorCedula('e', 12345678).subscribe(persona => {
            expect(persona?.primerNombre).toBe('Ana');
            done();
        });

        const req = httpMock.expectOne(request =>
            request.url === `${environment.apiUrl}/Saime/buscar` &&
            request.params.get('letra') === 'E' &&
            request.params.get('numcedula') === '12345678'
        );
        expect(req.request.method).toBe('GET');
        req.flush({ numcedula: 12345678, letra: 'E', primerNombre: 'Ana' });
    });

    it('devuelve null si SAIME no encuentra el documento', (done) => {
        service.buscarPorCedula('V', 12345678).subscribe(persona => {
            expect(persona).toBeNull();
            done();
        });

        const req = httpMock.expectOne(request => request.url === `${environment.apiUrl}/Saime/buscar`);
        req.flush({ detail: 'No encontrado' }, { status: 404, statusText: 'Not Found' });
    });
});
