import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { PreguntasSeguridadService } from '@/core/services/preguntas-seguridad.service';
import { getApiErrorMessage } from '@/core/http/error.util';
import { PgPreguntaSeguridadResponseDto } from '@/core/models/pregunta-seguridad.model';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';

/**
 * Administración del catálogo maestro de preguntas de seguridad.
 * Acceso exclusivo para el rol Administrador (validado también en el backend).
 */
@Component({
    selector: 'app-sgvti-catalogo-preguntas',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule, ButtonModule, CheckboxModule, DialogModule, IconFieldModule, InputIconModule, InputTextModule, TableModule, TagModule, TooltipModule, PageHeaderComponent],
    templateUrl: './catalogo-preguntas.component.html'
})
export class SgvtiCatalogoPreguntasComponent implements OnInit {
    private readonly preguntasService = inject(PreguntasSeguridadService);
    private readonly formBuilder = inject(FormBuilder);
    private readonly messageService = inject(MessageService);
    private readonly confirmationService = inject(ConfirmationService);

    readonly cargando = signal<boolean>(false);
    readonly guardando = signal<boolean>(false);
    readonly filtro = signal<string>('');
    readonly modalVisible = signal<boolean>(false);
    readonly preguntaEditando = signal<PgPreguntaSeguridadResponseDto | null>(null);
    readonly errorFormulario = signal<string | null>(null);

    readonly form = this.formBuilder.nonNullable.group({
        sdescripcion: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(250)]],
        benabled: [true]
    });

    readonly preguntasFiltradas = computed(() => {
        const texto = this.normalizarTexto(this.filtro());
        const lista = this.preguntasService.catalogo();
        if (!texto) return lista;
        return lista.filter((pregunta) => this.normalizarTexto(pregunta.sdescripcion).includes(texto));
    });

    readonly esEdicion = computed(() => this.preguntaEditando() !== null);
    readonly tituloModal = computed(() => (this.esEdicion() ? 'Editar pregunta de seguridad' : 'Nueva pregunta de seguridad'));

    ngOnInit(): void {
        this.cargar();
    }

    cargar(): void {
        this.cargando.set(true);
        this.preguntasService
            .listarCatalogo(false)
            .pipe(finalize(() => this.cargando.set(false)))
            .subscribe({
                error: (err) => {
                    this.messageService.add({
                        severity: 'error',
                        summary: 'Error',
                        detail: getApiErrorMessage(err, 'No fue posible cargar el catálogo de preguntas de seguridad.')
                    });
                }
            });
    }

    abrirNueva(): void {
        this.preguntaEditando.set(null);
        this.errorFormulario.set(null);
        this.form.reset({ sdescripcion: '', benabled: true });
        this.modalVisible.set(true);
    }

    abrirEdicion(pregunta: PgPreguntaSeguridadResponseDto): void {
        this.preguntaEditando.set(pregunta);
        this.errorFormulario.set(null);
        this.form.reset({
            sdescripcion: pregunta.sdescripcion,
            benabled: pregunta.benabled
        });
        this.modalVisible.set(true);
    }

    cerrarModal(): void {
        this.modalVisible.set(false);
        this.guardando.set(false);
    }

    guardar(): void {
        this.errorFormulario.set(null);

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            return;
        }

        const valores = this.form.getRawValue();
        const editando = this.preguntaEditando();
        const peticion = editando
            ? this.preguntasService.actualizarPregunta(editando.idPreguntaSeg, {
                  sdescripcion: valores.sdescripcion.trim(),
                  benabled: valores.benabled
              })
            : this.preguntasService.crearPregunta({ sdescripcion: valores.sdescripcion.trim() });

        this.guardando.set(true);
        peticion.pipe(finalize(() => this.guardando.set(false))).subscribe({
            next: (pregunta) => {
                this.cerrarModal();
                this.messageService.add({
                    severity: 'success',
                    summary: editando ? 'Pregunta actualizada' : 'Pregunta creada',
                    detail: `La pregunta "${pregunta.sdescripcion}" fue ${editando ? 'actualizada' : 'registrada'} correctamente.`
                });
                this.cargar();
            },
            error: (err) => {
                this.errorFormulario.set(getApiErrorMessage(err, 'No fue posible guardar la pregunta de seguridad.'));
            }
        });
    }

    confirmarCambioEstado(pregunta: PgPreguntaSeguridadResponseDto): void {
        const habilitar = !pregunta.benabled;

        this.confirmationService.confirm({
            message: `¿Está seguro de que desea ${habilitar ? 'habilitar' : 'deshabilitar'} la pregunta "${pregunta.sdescripcion}"?`,
            header: `Confirmar ${habilitar ? 'habilitación' : 'deshabilitación'}`,
            icon: habilitar ? 'pi pi-check-circle text-green-500' : 'pi pi-exclamation-triangle text-amber-500',
            acceptLabel: habilitar ? 'Sí, habilitar' : 'Sí, deshabilitar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: habilitar ? 'p-button-success' : 'p-button-warn',
            rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
            accept: () => {
                this.preguntasService.cambiarEstadoPregunta(pregunta.idPreguntaSeg, habilitar).subscribe({
                    next: (resultado) => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Estado actualizado',
                            detail: resultado.mensaje || `La pregunta fue ${habilitar ? 'habilitada' : 'deshabilitada'} correctamente.`
                        });
                        this.cargar();
                    },
                    error: (err) => {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: getApiErrorMessage(err, 'No fue posible cambiar el estado de la pregunta.')
                        });
                    }
                });
            }
        });
    }

    confirmarEliminar(pregunta: PgPreguntaSeguridadResponseDto): void {
        this.confirmationService.confirm({
            message: `La pregunta "${pregunta.sdescripcion}" será desactivada (borrado lógico) y dejará de estar disponible para nuevas configuraciones. Las preguntas ya asignadas a funcionarios no se eliminan. ¿Desea continuar?`,
            header: 'Confirmar desactivación',
            icon: 'pi pi-exclamation-triangle text-red-500',
            acceptLabel: 'Sí, desactivar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-danger',
            rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
            accept: () => {
                this.preguntasService.desactivarPregunta(pregunta.idPreguntaSeg).subscribe({
                    next: (resultado) => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Pregunta desactivada',
                            detail: resultado?.mensaje || 'La pregunta de seguridad fue desactivada correctamente.'
                        });
                        this.cargar();
                    },
                    error: (err) => {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: getApiErrorMessage(err, 'No fue posible desactivar la pregunta de seguridad.')
                        });
                    }
                });
            }
        });
    }

    get descripcionInvalida(): boolean {
        const control = this.form.controls.sdescripcion;
        return control.invalid && (control.dirty || control.touched);
    }

    private normalizarTexto(valor: string): string {
        return valor
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }
}
