import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { FuncionariosService } from './funcionarios.service';
import { environment } from '../../../environments/environment';
import { PgFuncionarioResponseDto } from '../models/funcionario.model';

describe('FuncionariosService', () => {
    let service: FuncionariosService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), FuncionariosService]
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

    it('buscarPorCedula debe consultar GET /Funcionarios/cedula/{nacionalidad}/{cedula} y normalizar IDs', async () => {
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

        const promesa = firstValueFrom(service.buscarPorCedula('V', 12345678));
        const req = httpMock.expectOne(`${environment.apiUrl}/Funcionarios/cedula/V/12345678`);
        expect(req.request.method).toBe('GET');
        req.flush(dummyResponse);

        const funcionario = await promesa;
        expect(funcionario).toBeTruthy();
        expect(funcionario?.idFuncionario).toBe(10);
        expect(typeof funcionario?.idFuncionario).toBe('number');
        expect(funcionario?.snacionalidad).toBe('V');
        expect(funcionario?.ncedulaIdent).toBe(12345678);
    });

    it('buscarPorCedula debe retornar null en caso de 404 Not Found', async () => {
        const promesa = firstValueFrom(service.buscarPorCedula('V', 99999999));
        const req = httpMock.expectOne(`${environment.apiUrl}/Funcionarios/cedula/V/99999999`);
        req.flush('No encontrado', { status: 404, statusText: 'Not Found' });

        const funcionario = await promesa;
        expect(funcionario).toBeNull();
    });

    it('actualizar debe enviar PUT a /Funcionarios/{id}', async () => {
        const updateDto = {
            sprimerNombre: 'Juan Modificado',
            benabled: false
        };

        const promesa = firstValueFrom(service.actualizar(10, updateDto));
        const req = httpMock.expectOne(`${environment.apiUrl}/Funcionarios/10`);
        expect(req.request.method).toBe('PUT');
        expect(req.request.body).toEqual(updateDto);
        req.flush({ idFuncionario: 10, ...updateDto });

        const actualizado = await promesa;
        expect(actualizado.idFuncionario).toBe(10);
    });
});
