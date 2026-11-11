import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { PreguntasSeguridadService } from './preguntas-seguridad.service';
import { environment } from '../../../environments/environment';
import { PgEstadoPreguntasSeguridadDto, PgPreguntaSeguridadResponseDto } from '../models/pregunta-seguridad.model';

describe('PreguntasSeguridadService', () => {
    let service: PreguntasSeguridadService;
    let httpMock: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [HttpClientTestingModule],
            providers: [PreguntasSeguridadService]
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

    it('listarCatalogo debe consultar GET /PreguntasSeguridad y normalizar los IDs', (done) => {
        const respuesta: PgPreguntaSeguridadResponseDto[] = [
            {
                idPreguntaSeg: 3 as any,
                sdescripcion: '¿Cuál es el nombre de su primera mascota?',
                benabled: true,
                dfechaCreacion: '2026-11-11T00:00:00Z'
            }
        ];

        service.listarCatalogo(true).subscribe((lista) => {
            expect(lista.length).toBe(1);
            expect(typeof lista[0].idPreguntaSeg).toBe('number');
            expect(service.catalogo().length).toBe(1);
            done();
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/PreguntasSeguridad?soloActivas=true`);
        expect(req.request.method).toBe('GET');
        req.flush(respuesta);
    });

    it('crearPregunta debe enviar POST /PreguntasSeguridad', (done) => {
        service.crearPregunta({ sdescripcion: '¿Cuál es su ciudad natal?' }).subscribe((pregunta) => {
            expect(pregunta.idPreguntaSeg).toBe(5);
            done();
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/PreguntasSeguridad`);
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toEqual({ sdescripcion: '¿Cuál es su ciudad natal?' });
        req.flush({ idPreguntaSeg: 5, sdescripcion: '¿Cuál es su ciudad natal?', benabled: true, dfechaCreacion: '2026-11-11T00:00:00Z' });
    });

    it('cambiarEstadoPregunta debe enviar PATCH con el parámetro benabled', (done) => {
        service.cambiarEstadoPregunta(5, false).subscribe((resultado) => {
            expect(resultado.success).toBeTrue();
            done();
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/PreguntasSeguridad/5/estado?benabled=false`);
        expect(req.request.method).toBe('PATCH');
        req.flush({ success: true, mensaje: 'Pregunta deshabilitada exitosamente.' });
    });

    it('obtenerEstado debe consultar GET /Seguridad/estado', (done) => {
        const estado: PgEstadoPreguntasSeguridadDto = {
            tienePreguntasConfiguradas: false,
            totalConfiguradas: 0,
            maximoPermitido: 6,
            requiereConfiguracion: true,
            mensaje: 'Debe configurar sus preguntas de seguridad.'
        };

        service.obtenerEstado().subscribe((resultado) => {
            expect(resultado.requiereConfiguracion).toBeTrue();
            expect(service.estado()).toEqual(estado);
            done();
        });

        const req = httpMock.expectOne(`${environment.apiUrl}/Seguridad/estado`);
        expect(req.request.method).toBe('GET');
        req.flush(estado);
    });

    it('asignarMisPreguntas debe enviar POST /Seguridad/mis-preguntas', (done) => {
        const dto = {
            preguntas: [{ idPreguntaSeg: 5, respuesta: 'Caracas' }]
        };

        service.asignarMisPreguntas(dto).subscribe((estado) => {
            expect(estado.totalConfiguradas).toBe(1);
            done();
        });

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
    });
});
