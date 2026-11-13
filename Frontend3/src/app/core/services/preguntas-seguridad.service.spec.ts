import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { PreguntasSeguridadService } from './preguntas-seguridad.service';
import { environment } from '../../../environments/environment';
import { PgEstadoPreguntasSeguridadDto, PgPreguntaSeguridadResponseDto } from '../models/pregunta-seguridad.model';

describe('PreguntasSeguridadService', () => {
    let service: PreguntasSeguridadService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting(), PreguntasSeguridadService]
        });
        service = TestBed.inject(PreguntasSeguridadService);
        httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        httpMock.verify();
    });

    it('debe crearse correctamente', () => {
        expect(service).toBeTruthy();
    });

    it('listarCatalogo debe consultar GET /PreguntasSeguridad y normalizar los IDs', async () => {
        const respuesta: PgPreguntaSeguridadResponseDto[] = [
            {
                idPreguntaSeg: 3 as any,
                sdescripcion: '¿Cuál es el nombre de su primera mascota?',
                benabled: true,
                dfechaCreacion: '2026-11-11T00:00:00Z'
            }
        ];

        const promesa = firstValueFrom(service.listarCatalogo(true));
        const req = httpMock.expectOne(`${environment.apiUrl}/PreguntasSeguridad?soloActivas=true`);
        expect(req.request.method).toBe('GET');
        req.flush(respuesta);

        const lista = await promesa;
        expect(lista.length).toBe(1);
        expect(typeof lista[0].idPreguntaSeg).toBe('number');
        expect(service.catalogo().length).toBe(1);
    });

    it('crearPregunta debe enviar POST /PreguntasSeguridad', async () => {
        const promesa = firstValueFrom(service.crearPregunta({ sdescripcion: '¿Cuál es su ciudad natal?' }));
        const req = httpMock.expectOne(`${environment.apiUrl}/PreguntasSeguridad`);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({ sdescripcion: '¿Cuál es su ciudad natal?' });
        req.flush({ idPreguntaSeg: 5, sdescripcion: '¿Cuál es su ciudad natal?', benabled: true, dfechaCreacion: '2026-11-11T00:00:00Z' });

        const pregunta = await promesa;
        expect(pregunta.idPreguntaSeg).toBe(5);
    });

    it('cambiarEstadoPregunta debe enviar PATCH con el parámetro benabled', async () => {
        const promesa = firstValueFrom(service.cambiarEstadoPregunta(5, false));
        const req = httpMock.expectOne(`${environment.apiUrl}/PreguntasSeguridad/5/estado?benabled=false`);
        expect(req.request.method).toBe('PATCH');
        req.flush({ success: true, mensaje: 'Pregunta deshabilitada exitosamente.' });

        const resultado = await promesa;
        expect(resultado.success).toBe(true);
    });

    it('obtenerEstado debe consultar GET /Seguridad/estado', async () => {
        const estado: PgEstadoPreguntasSeguridadDto = {
            tienePreguntasConfiguradas: false,
            totalConfiguradas: 0,
            maximoPermitido: 6,
            requiereConfiguracion: true,
            mensaje: 'Debe configurar sus preguntas de seguridad.'
        };

        const promesa = firstValueFrom(service.obtenerEstado());
        const req = httpMock.expectOne(`${environment.apiUrl}/Seguridad/estado`);
        expect(req.request.method).toBe('GET');
        req.flush(estado);

        const resultado = await promesa;
        expect(resultado.requiereConfiguracion).toBe(true);
        expect(service.estado()).toEqual(estado);
    });

    it('asignarMisPreguntas debe enviar POST /Seguridad/mis-preguntas', async () => {
        const dto = {
            preguntas: [{ idPreguntaSeg: 5, respuesta: 'Caracas' }]
        };

        const promesa = firstValueFrom(service.asignarMisPreguntas(dto));
        const req = httpMock.expectOne(`${environment.apiUrl}/Seguridad/mis-preguntas`);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual(dto);
        req.flush({
            tienePreguntasConfiguradas: true,
            totalConfiguradas: 1,
            maximoPermitido: 6,
            requiereConfiguracion: false,
            mensaje: 'Se han configurado exitosamente 1 preguntas de seguridad.'
        });

        const estado = await promesa;
        expect(estado.totalConfiguradas).toBe(1);
    });
});
