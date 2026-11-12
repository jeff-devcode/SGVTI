import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { MessageModule } from 'primeng/message';
import { MessageService } from 'primeng/api';
import { FuncionariosService } from '@/core/services/funcionarios.service';
import { PgFuncionarioResponseDto } from '@/core/models/funcionario.model';
import { SesionDetallePanelComponent } from '../sesion-detalle-panel/sesion-detalle-panel.component';
import { SesionFormComponent } from '../sesion-form/sesion-form.component';
import { getApiErrorMessage } from '@/core/http/error.util';

export type VistaBuscador = 'busqueda' | 'encontrado' | 'no_encontrado' | 'alta' | 'edicion';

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
export class SesionesBuscarCedulaComponent {
    @Input() prefillNacionalidad: string = 'V';
    @Input() prefillCedula?: number;

    @Output() funcionarioCreado = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() funcionarioActualizado = new EventEmitter<PgFuncionarioResponseDto>();
    @Output() cancelar = new EventEmitter<void>();

    private funcionariosService = inject(FuncionariosService);
    private messageService = inject(MessageService);

    snacionalidad: string = 'V';
    ncedulaIdentStr: string = '';
    buscando = signal<boolean>(false);
    errorBusqueda = signal<string>('');
    vista = signal<VistaBuscador>('busqueda');
    funcionarioEncontrado = signal<PgFuncionarioResponseDto | null>(null);

    nacionalidades = [
        { label: 'V - Venezolano', value: 'V' },
        { label: 'E - Extranjero', value: 'E' },
        { label: 'J - Jurídico / Especial', value: 'J' }
    ];

    ncedulaIdentNum(): number {
        return Number(this.ncedulaIdentStr) || 0;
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
        this.funcionarioEncontrado.set(null);

        this.funcionariosService.buscarPorCedula(this.snacionalidad, cedulaNum).subscribe({
            next: (funcionario) => {
                this.buscando.set(false);
                if (funcionario) {
                    this.funcionarioEncontrado.set(funcionario);
                    this.vista.set('encontrado');
                } else {
                    this.vista.set('no_encontrado');
                }
            },
            error: (err) => {
                this.buscando.set(false);
                const mensaje = getApiErrorMessage(err, 'Error al consultar el documento del funcionario.');
                this.errorBusqueda.set(mensaje);
            }
        });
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
        this.vista.set('no_encontrado');
    }

    limpiar(): void {
        this.ncedulaIdentStr = '';
        this.errorBusqueda.set('');
        this.funcionarioEncontrado.set(null);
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
