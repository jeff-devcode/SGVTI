import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { FuncionariosService } from './funcionarios.service';
import { environment } from '../../../environments/environment';
import { PgFuncionarioResponseDto } from '../models/funcionario.model';

describe('FuncionariosService', () => {
    let service: FuncionariosService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [FuncionariosService]
        });
        service = TestBed.inject(FuncionariosService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe crearse correctamente', () => {
        expect(service).toBeTruthy();
    });

    it('buscarPorCedula debe consultar GET /Funcionarios/cedula/{nacionalidad}/{cedula} y normalizar IDs', (done) => {
        const dummyResponse: PgFuncionarioResponseDto = {
            idFuncionario: 10 as any,
            snacionalidad: 'V',
            ncedulaIdent: 12345678,
            sprimerNombre: 'Juan',
            sprimerApellido: 'Pérez',
            rolId: 3 as any,
            salaId: 2 as any,
            benabled: true
        };

        service.buscarPorCedula('V', 12345678).subscribe(funcionario => {
            expect(funcionario).toBeTruthy();
            expect(funcionario?.idFuncionario).toBe(10);
            expect(typeof funcionario?.idFuncionario).toBe('number');
            expect(funcionario?.snacionalidad).toBe('V');
            expect(funcionario?.ncedulaIdent).toBe(12345678);
            done();
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/Funcionarios/cedula/V/12345678`);
        expect(req.request.method).toBe('GET');
        req.flush(dummyResponse);
    });

    it('buscarPorCedula debe retornar null en caso de 404 Not Found', (done) => {
        service.buscarPorCedula('V', 99999999).subscribe(funcionario => {
            expect(funcionario).toBeNull();
            done();
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/Funcionarios/cedula/V/99999999`);
        req.flush('No encontrado', { status: 404, statusText: 'Not Found' });
    });

    it('actualizar debe enviar PUT a /Funcionarios/{id}', (done) => {
        const updateDto = {
            sprimerNombre: 'Juan Modificado',
            benabled: false
        };

        service.actualizar(10, updateDto).subscribe(actualizado => {
            expect(actualizado.idFuncionario).toBe(10);
            done();
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/Funcionarios/10`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual(updateDto);
        req.flush({ idFuncionario: 10, ...updateDto });
    });
});

