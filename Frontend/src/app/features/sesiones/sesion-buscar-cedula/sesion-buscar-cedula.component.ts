import { Component, OnInit, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { MessageService } from 'primeng/api';
import { FuncionariosService } from '@/core/services/funcionarios.service';
import { PgFuncionarioResponseDto } from '@/core/models/funcionario.model';
import { SaimePersonaDto } from '@/core/models/saime.model';
import { SaimeService } from '@/core/services/saime.service';
import { SesionDetallePanelComponent } from '../sesion-detalle-panel/sesion-detalle-panel.component';
import { SesionFormComponent } from '../sesion-form/sesion-form.component';
import { getApiErrorMessage } from '@/core/http/error.util';
import { catchError, map, switchMap } from 'rxjs/operators';
import { Observable, of } from 'rxjs';

export type VistaBuscador = 'busqueda' | 'encontrado' | 'no_encontrado' | 'saime_encontrado' | 'alta' | 'edicion';

@Component({
    selector: 'app-sesiones-buscar-cedula',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        InputTextModule,
        SelectModule,
        ButtonModule,
        MessageModule,
        SesionDetallePanelComponent,
        SesionFormComponent
    ],
    templateUrl: './sesion-buscar-cedula.component.html'
})
export class SesionesBuscarCedulaComponent implements OnInit {
    @Input() prefillNacionalidad: string = 'V';
    @Input() prefillCedula?: number;

    @Output() funcionarioCreado = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() funcionarioActualizado = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() cancelar = new EventEmitter<void>();

    private funcionariosService = inject(FuncionariosService);
    private saimeService = inject(SaimeService);
    private messageService = inject(MessageService);

    snacionalidad: string = 'V';
    ncedulaIdentStr: string = '';
    buscando = signal<boolean>(false);
    errorBusqueda = signal<string>('');
    saimeConsultaFallida = signal<boolean>(false);
    vista = signal<VistaBuscador>('busqueda');
    funcionarioEncontrado = signal<PgFuncionarioResponseDto | null>(null);
    personaSaime = signal<SaimePersonaDto | null>(null);
    datosSaimeIniciales = signal<Partial<Pick<PgFuncionarioResponseDto, 'sprimerNombre' | 'ssegundoNombre' | 'sprimerApellido' | 'ssegundoApellido'>> | null>(null);

    ngOnInit(): void {
        this.snacionalidad = this.prefillNacionalidad || 'V';
        this.ncedulaIdentStr = this.prefillCedula ? String(this.prefillCedula) : '';
    }

    ncedulaIdentNum(): number {
        return Number(this.ncedulaIdentStr) || 0;
    }

    nombrePersonaSaime(): string {
        const persona = this.personaSaime();
        if (!persona) return '';

        return persona.nombreCompleto || [
            persona.primerNombre,
            persona.segundoNombre,
            persona.primerApellido,
            persona.segundoApellido
        ].filter((parte): parte is string => !!parte).join(' ');
    }

    filtrarSoloNumeros(event: any): void {
        const input = event.target as HTMLInputElement;
        this.ncedulaIdentStr = input.value.replace(/\D/g, '').slice(0, 9);
        this.errorBusqueda.set('');
    }

    buscar(): void {
        const cedulaNum = Number(this.ncedulaIdentStr);
        if (!cedulaNum || isNaN(cedulaNum)) {
            this.errorBusqueda.set('Por favor ingrese un número de documento válido.');
            return;
        }

        this.buscando.set(true);
        this.errorBusqueda.set('');
        this.saimeConsultaFallida.set(false);
        this.funcionarioEncontrado.set(null);
        this.personaSaime.set(null);
        this.datosSaimeIniciales.set(null);
        this.vista.set('busqueda');

        this.buscarFuncionarioEnSistema(cedulaNum).pipe(
            switchMap(funcionario => {
                if (funcionario) {
                    return of({ funcionario, persona: null, nacionalidadPersona: null, errorSaime: null });
                }

                return this.buscarSaimePorCedula(cedulaNum).pipe(
                    map(resultado => ({
                        funcionario: null,
                        persona: resultado.persona,
                        nacionalidadPersona: resultado.nacionalidad,
                        errorSaime: null
                    })),
                    catchError(error => of({ funcionario: null, persona: null, nacionalidadPersona: null, errorSaime: error }))
                );
            })
        ).subscribe({
            next: ({ funcionario, persona, nacionalidadPersona, errorSaime }) => {
                this.buscando.set(false);
                if (funcionario) {
                    this.funcionarioEncontrado.set(funcionario);
                    this.snacionalidad = (funcionario.snacionalidad || this.snacionalidad).toUpperCase();
                    this.vista.set('encontrado');
                } else if (persona) {
                    this.personaSaime.set(persona);
                    this.snacionalidad = nacionalidadPersona || 'V';
                    this.datosSaimeIniciales.set({
                        sprimerNombre: persona.primerNombre || '',
                        ssegundoNombre: persona.segundoNombre || '',
                        sprimerApellido: persona.primerApellido || '',
                        ssegundoApellido: persona.segundoApellido || ''
                    });
                    this.vista.set('saime_encontrado');
                } else {
                    this.vista.set('no_encontrado');
                    if (errorSaime) {
                        this.saimeConsultaFallida.set(true);
                        this.errorBusqueda.set(`${getApiErrorMessage(errorSaime, 'No fue posible consultar SAIME.')} Puede registrar el funcionario manualmente.`);
                    }
                }
            },
            error: (err) => {
                this.buscando.set(false);
                const mensaje = getApiErrorMessage(err, 'Error al consultar el documento del funcionario.');
                this.errorBusqueda.set(mensaje);
            }
        });
    }

    private nacionalidadesDeBusqueda(): [string, string] {
        const principal = (this.snacionalidad || 'V').toUpperCase();
        return [principal, principal === 'V' ? 'E' : 'V'];
    }

    private buscarFuncionarioEnSistema(cedula: number): Observable<PgFuncionarioResponseDto | null> {
        const [principal, alternativa] = this.nacionalidadesDeBusqueda();
        return this.funcionariosService.buscarPorCedula(principal, cedula).pipe(
            switchMap(funcionario => funcionario ? of(funcionario) : this.funcionariosService.buscarPorCedula(alternativa, cedula))
        );
    }

    private buscarSaimePorCedula(cedula: number): Observable<{ persona: SaimePersonaDto | null; nacionalidad: string }> {
        const [principal, alternativa] = this.nacionalidadesDeBusqueda();
        return this.saimeService.buscarPorCedula(principal, cedula).pipe(
            switchMap(persona => {
                if (persona) {
                    return of({ persona, nacionalidad: (persona.letra || principal).toUpperCase() });
                }
                return this.saimeService.buscarPorCedula(alternativa, cedula).pipe(
                    map(personaAlternativa => ({
                        persona: personaAlternativa,
                        nacionalidad: (personaAlternativa?.letra || alternativa).toUpperCase()
                    }))
                );
            })
        );
    }

    iniciarAltaDirecta(): void {
        this.vista.set('alta');
    }

    iniciarEdicion(funcionario: PgFuncionarioResponseDto): void {
        this.funcionarioEncontrado.set(funcionario);
        this.vista.set('edicion');
    }

    cancelarEdicion(): void {
        this.vista.set('encontrado');
    }

    cancelarFormulario(): void {
        this.vista.set(this.personaSaime() ? 'saime_encontrado' : 'no_encontrado');
    }

    limpiar(): void {
        this.ncedulaIdentStr = '';
        this.errorBusqueda.set('');
        this.saimeConsultaFallida.set(false);
        this.funcionarioEncontrado.set(null);
        this.personaSaime.set(null);
        this.datosSaimeIniciales.set(null);
        this.snacionalidad = this.prefillNacionalidad || 'V';
        this.vista.set('busqueda');
    }

    onEstadoCambiado(funcionario: PgFuncionarioResponseDto): void {
        this.funcionarioEncontrado.set(funcionario);
        this.funcionarioActualizado.emit(funcionario);
    }

    onFuncionarioCreado(funcionario: any): void {
        this.funcionarioCreado.emit(funcionario);
        this.limpiar();
    }

    onFuncionarioActualizado(funcionario: PgFuncionarioResponseDto): void {
        this.funcionarioEncontrado.set(funcionario);
        this.funcionarioActualizado.emit(funcionario);
        this.vista.set('encontrado');
    }
}
