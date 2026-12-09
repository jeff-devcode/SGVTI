import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ConfirmationService, MessageService } from 'primeng/api';
import { TurnosService } from '@/core/services/turnos.service';
import { SalasService } from '@/core/services/salas.service';
import { CatalogosService } from '@/core/services/catalogos.service';
import { PgSalaResponseDto } from '@/core/models/sala.model';
import { PgTipoAtencionResponseDto } from '@/core/models/tipo-atencion.model';
import { PgTurnoResponseDto } from '@/core/models/turno.model';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';
import { getApiErrorMessage } from '@/core/http/error.util';
import { forkJoin } from 'rxjs';

@Component({
    selector: 'app-sgvti-salas',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ButtonModule,
        TagModule,
        DialogModule,
        InputTextModule,
        SelectModule,
        PageHeaderComponent
    ],
    templateUrl: './salas.component.html'
})
export class SgvtiSalasComponent implements OnInit {
    cargando = false;
    guardandoMotivo = false;
    editorVisible = false;
    motivoEditandoId: number | null = null;
    cambiandoEstadoMotivoId: number | null = null;
    motivoNuevo = '';
    salaIdNueva: number | null = null;

    constructor(
        public turnosService: TurnosService,
        public salasService: SalasService,
        public catalogosService: CatalogosService,
        private messageService: MessageService,
        private confirmationService: ConfirmationService
    ) {}

    ngOnInit(): void {
        this.refrescar();
    }

    refrescar(): void {
        this.turnosService.listar().subscribe();
        this.cargando = true;
        forkJoin({
            salas: this.salasService.listar(false),
            motivos: this.catalogosService.listarTiposAtencion(false)
        }).subscribe({
            next: () => (this.cargando = false),
            error: (error: unknown) => {
                this.cargando = false;
                console.error('Error al actualizar salas:', error);
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error al cargar catálogo',
                    detail: getApiErrorMessage(error, 'No se pudieron cargar las salas y sus motivos.')
                });
            }
        });
    }

    get motivosDisponibles(): PgTipoAtencionResponseDto[] {
        return this.catalogosService.tiposAtencion();
    }

    get salasActivas(): PgSalaResponseDto[] {
        return this.salasService.salas().filter(sala => sala.benabled === true);
    }

    getMotivosSala(sala: PgSalaResponseDto): PgTipoAtencionResponseDto[] {
        return this.motivosDisponibles.filter(motivo => Number(motivo.salaId) === Number(sala.idSala));
    }

    nuevoMotivo(): void {
        this.motivoEditandoId = null;
        this.motivoNuevo = '';
        this.salaIdNueva = null;
        this.editorVisible = true;
    }

    editarMotivo(motivo: PgTipoAtencionResponseDto): void {
        if (motivo.idTipoAtencion === undefined) return;

        this.motivoEditandoId = motivo.idTipoAtencion;
        this.motivoNuevo = motivo.snombre ?? '';
        this.salaIdNueva = motivo.salaId ?? null;
        this.editorVisible = true;
    }

    guardarMotivo(): void {
        const nombre = this.motivoNuevo.trim();
        if (!nombre) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Motivo requerido',
                detail: 'Indique el nombre del motivo.'
            });
            return;
        }

        if (this.salaIdNueva === null || !this.salasActivas.some(sala => sala.idSala === this.salaIdNueva)) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Sala requerida',
                detail: 'Seleccione la sala a la que pertenece el motivo.'
            });
            return;
        }

        const duplicado = this.motivosDisponibles.some(motivo =>
            motivo.idTipoAtencion !== this.motivoEditandoId &&
            motivo.benabled !== false &&
            Number(motivo.salaId) === Number(this.salaIdNueva) &&
            motivo.snombre?.trim().toLocaleLowerCase() === nombre.toLocaleLowerCase()
        );
        if (duplicado) {
            this.messageService.add({
                severity: 'warn',
                summary: 'Motivo existente',
                detail: 'Ese motivo ya está registrado para la sala seleccionada.'
            });
            return;
        }

        const motivoEdicion = this.motivoEditandoId === null
            ? undefined
            : this.motivosDisponibles.find(motivo => motivo.idTipoAtencion === this.motivoEditandoId);
        if (this.motivoEditandoId !== null && !motivoEdicion) {
            this.messageService.add({
                severity: 'error',
                summary: 'Motivo no disponible',
                detail: 'Actualice el catálogo e intente nuevamente.'
            });
            return;
        }

        const guardado$ = this.motivoEditandoId === null
            ? this.catalogosService.crearTipoAtencion({
                snombre: nombre,
                salaId: this.salaIdNueva
            })
            : this.catalogosService.actualizarTipoAtencion(this.motivoEditandoId, {
                snombre: nombre,
                sdescripcion: motivoEdicion?.sdescripcion ?? null,
                benabled: motivoEdicion?.benabled !== false,
                salaId: this.salaIdNueva
            });

        this.guardandoMotivo = true;
        guardado$.subscribe({
            next: () => {
                this.guardandoMotivo = false;
                this.editorVisible = false;
                this.messageService.add({
                    severity: 'success',
                    summary: this.motivoEditandoId === null ? 'Motivo creado' : 'Motivo actualizado',
                    detail: `${nombre} fue asignado a la sala seleccionada.`
                });
                this.motivoEditandoId = null;
            },
            error: err => {
                this.guardandoMotivo = false;
                this.messageService.add({
                    severity: 'error',
                    summary: this.motivoEditandoId === null ? 'Error al crear motivo' : 'Error al actualizar motivo',
                    detail: getApiErrorMessage(err, 'No se pudo guardar el motivo.')
                });
            }
        });
    }

    cambiarEstadoMotivo(motivo: PgTipoAtencionResponseDto): void {
        const motivoId = motivo.idTipoAtencion;
        const salaId = motivo.salaId;
        if (motivoId === undefined || salaId == null) return;

        const habilitar = motivo.benabled === false;
        const accion = habilitar ? 'habilitar' : 'inhabilitar';
        this.confirmationService.confirm({
            message: `¿Desea ${accion} "${motivo.snombre}"? ${
                habilitar
                    ? 'Volverá a aparecer en nuevas solicitudes.'
                    : 'Dejará de aparecer en nuevas solicitudes y se conservará el historial.'
            }`,
            header: `Confirmar ${accion} motivo`,
            icon: habilitar ? 'pi pi-check-circle' : 'pi pi-exclamation-triangle',
            acceptLabel: habilitar ? 'Habilitar' : 'Inhabilitar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: habilitar ? 'p-button-success' : 'p-button-danger',
            accept: () => {
                this.cambiandoEstadoMotivoId = motivoId;
                this.catalogosService.actualizarTipoAtencion(motivoId, {
                    snombre: motivo.snombre,
                    sdescripcion: motivo.sdescripcion,
                    benabled: habilitar,
                    salaId
                }).subscribe({
                    next: () => {
                        this.cambiandoEstadoMotivoId = null;
                        this.messageService.add({
                            severity: 'success',
                            summary: `Motivo ${habilitar ? 'habilitado' : 'inhabilitado'}`,
                            detail: habilitar
                                ? 'El motivo volverá a aparecer en nuevas solicitudes.'
                                : 'El motivo ya no aparecerá en nuevas solicitudes.'
                        });
                    },
                    error: err => {
                        this.cambiandoEstadoMotivoId = null;
                        this.messageService.add({
                            severity: 'error',
                            summary: `Error al ${accion} motivo`,
                            detail: getApiErrorMessage(err, `No se pudo ${accion} el motivo.`)
                        });
                    }
                });
            }
        });
    }

    contarSalasActivas(): number {
        return this.salasService.salas().filter(sala => sala.benabled === true).length;
    }

    contarTurnosEnAtencion(): number {
        return this.turnosService.turnos().filter(turno => this.estaEnAtencion(turno)).length;
    }

    private coincideSala(turno: PgTurnoResponseDto, sala: PgSalaResponseDto): boolean {
        if (turno.salaId !== undefined && sala.idSala !== undefined) {
            return Number(turno.salaId) === Number(sala.idSala);
        }

        return this.normalizar(turno.nombreSala ?? '') === this.normalizar(sala.snombre ?? '');
    }

    private estaEnAtencion(turno: PgTurnoResponseDto): boolean {
        return this.normalizar(turno.estado ?? '') === 'enatencion';
    }

    private estaEnEspera(turno: PgTurnoResponseDto): boolean {
        return this.normalizar(turno.estado ?? '') === 'enespera';
    }

    private normalizar(valor: string): string {
        return valor
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '')
            .toLowerCase();
    }

    getEstadoSala(sala: PgSalaResponseDto): string {
        if (sala.benabled === false) return 'Inactiva';
        return this.getOcupacion(sala) > 0 ? 'En atención' : 'Disponible';
    }

    getEstadoSeverity(sala: PgSalaResponseDto): 'success' | 'info' | 'danger' {
        if (sala.benabled === false) return 'danger';
        return this.getOcupacion(sala) > 0 ? 'success' : 'info';
    }

    getOcupacion(sala: PgSalaResponseDto): number {
        return this.turnosService.turnos().filter(turno => this.coincideSala(turno, sala) && this.estaEnAtencion(turno)).length;
    }

    getEnEspera(sala: PgSalaResponseDto): number {
        return this.turnosService.turnos().filter(turno => this.coincideSala(turno, sala) && this.estaEnEspera(turno)).length;
    }

    getTurnosEnSala(sala: PgSalaResponseDto): PgTurnoResponseDto[] {
        return this.turnosService.turnos().filter(turno => this.coincideSala(turno, sala) && this.estaEnAtencion(turno));
    }

}
