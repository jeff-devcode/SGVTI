import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { SgvtiService } from '../services/sgvti.service';
import { PgSalaResponseDto, PgTurnoResponseDto } from '../models/sgvti.models';

@Component({
    selector: 'app-sgvti-salas',
    standalone: true,
    imports: [CommonModule, ButtonModule, TagModule],
    template: `
        <div class="card">
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <i class="pi pi-building text-primary text-2xl"></i>
                        <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Salas y Espacios de Atención</h1>
                    </div>
                    <p class="text-muted-color m-0 text-sm">
                        Estado de las salas y turnos asociados, según la información registrada en el sistema.
                    </p>
                </div>
                <p-button
                    label="Refrescar"
                    icon="pi pi-refresh"
                    severity="secondary"
                    [outlined]="true"
                    [loading]="cargando"
                    [disabled]="cargando"
                    (onClick)="refrescar()" />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                <div class="rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 p-4 flex items-center gap-3">
                    <span class="flex items-center justify-center w-11 h-11 rounded-xl bg-primary/10 text-primary">
                        <i class="pi pi-building text-xl"></i>
                    </span>
                    <div>
                        <span class="block text-xs text-muted-color">Salas registradas</span>
                        <strong class="text-xl text-surface-900 dark:text-surface-0">{{ sgvtiService.salas().length }}</strong>
                    </div>
                </div>
                <div class="rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 p-4 flex items-center gap-3">
                    <span class="flex items-center justify-center w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400">
                        <i class="pi pi-check-circle text-xl"></i>
                    </span>
                    <div>
                        <span class="block text-xs text-muted-color">Salas activas</span>
                        <strong class="text-xl text-surface-900 dark:text-surface-0">{{ contarSalasActivas() }}</strong>
                    </div>
                </div>
                <div class="rounded-xl border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 p-4 flex items-center gap-3">
                    <span class="flex items-center justify-center w-11 h-11 rounded-xl bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                        <i class="pi pi-users text-xl"></i>
                    </span>
                    <div>
                        <span class="block text-xs text-muted-color">Turnos en atención</span>
                        <strong class="text-xl text-surface-900 dark:text-surface-0">{{ contarTurnosEnAtencion() }}</strong>
                    </div>
                </div>
            </div>

            <div *ngIf="sgvtiService.salas().length > 0; else sinSalas" class="grid grid-cols-12 gap-6">
                <div *ngFor="let sala of sgvtiService.salas()" class="col-span-12 md:col-span-6 xl:col-span-4">
                    <article class="border border-surface-200 dark:border-surface-700 rounded-2xl p-5 bg-surface-0 dark:bg-surface-900 shadow-sm flex flex-col h-full hover:border-primary/50 transition-colors">
                        <div class="flex justify-between items-start gap-3 mb-4">
                            <div class="min-w-0">
                                <span class="text-xs font-semibold uppercase tracking-wide text-muted-color">
                                    Sala{{ sala.idSala ? ' #' + sala.idSala : '' }}
                                </span>
                                <h2 class="text-lg font-bold text-surface-900 dark:text-surface-0 mt-1 mb-0 break-words">
                                    {{ sala.snombre || 'Sala sin nombre' }}
                                </h2>
                            </div>
                            <p-tag
                                [value]="getEstadoSala(sala)"
                                [severity]="getEstadoSeverity(sala)" />
                        </div>

                        <div class="rounded-xl border border-surface-100 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/60 p-3 mb-4">
                            <div class="flex justify-between items-center text-xs mb-2">
                                <span class="text-muted-color">Turnos en atención</span>
                                <strong class="text-emerald-600 dark:text-emerald-400">{{ getOcupacion(sala) }}</strong>
                            </div>
                            <div class="flex justify-between items-center text-xs">
                                <span class="text-muted-color">Turnos en espera</span>
                                <strong class="text-amber-600 dark:text-amber-400">{{ getEnEspera(sala) }}</strong>
                            </div>
                        </div>

                        <div class="border-t border-surface-100 dark:border-surface-800 pt-3">
                            <span class="text-[11px] font-semibold text-muted-color uppercase block mb-2">
                                Ciudadanos en atención
                            </span>
                            <div *ngIf="getTurnosEnSala(sala).length > 0; else sinTurnos" class="flex flex-col gap-2">
                                <div *ngFor="let turno of getTurnosEnSala(sala)" class="text-xs flex justify-between items-center gap-3 bg-surface-50 dark:bg-surface-800/50 p-2 rounded-lg">
                                    <span class="font-medium text-surface-800 dark:text-surface-200 truncate">
                                        {{ turno.nombreVisitante || 'Ciudadano' }}
                                    </span>
                                    <span class="font-mono text-primary font-bold shrink-0">
                                        {{ turno.scodigo || (turno.idTurno ? '#' + turno.idTurno : 'Turno') }}
                                    </span>
                                </div>
                            </div>
                            <ng-template #sinTurnos>
                                <span class="text-xs text-muted-color italic">No hay turnos en atención en esta sala.</span>
                            </ng-template>
                        </div>

                        <div *ngIf="sala.dfechaCreacion" class="mt-4 text-[11px] text-muted-color flex items-center gap-1.5">
                            <i class="pi pi-calendar"></i>
                            <span>Registrada el {{ sala.dfechaCreacion | date:'dd/MM/yyyy' }}</span>
                        </div>
                    </article>
                </div>
            </div>

            <ng-template #sinSalas>
                <div class="rounded-2xl border border-dashed border-surface-300 dark:border-surface-600 py-12 px-6 text-center">
                    <i class="pi pi-building text-4xl text-muted-color/60 mb-3"></i>
                    <h2 class="text-lg font-semibold text-surface-800 dark:text-surface-200 m-0">No hay salas registradas</h2>
                    <p class="text-sm text-muted-color mt-2 mb-0">Cuando existan salas en el sistema, aparecerán aquí.</p>
                </div>
            </ng-template>
        </div>
    `
})
export class SgvtiSalasComponent implements OnInit {
    cargando = false;

    constructor(public sgvtiService: SgvtiService) {}

    ngOnInit(): void {
        this.refrescar();
    }

    refrescar(): void {
        this.sgvtiService.cargarTurnos();
        this.cargando = true;
        this.sgvtiService.cargarSalas(false).subscribe({
            next: () => (this.cargando = false),
            error: (error: unknown) => {
                this.cargando = false;
                console.error('Error al actualizar salas:', error);
            }
        });
    }

    contarSalasActivas(): number {
        return this.sgvtiService.salas().filter(sala => sala.benabled === true).length;
    }

    contarTurnosEnAtencion(): number {
        return this.sgvtiService.turnos().filter(turno => this.estaEnAtencion(turno)).length;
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
        return this.sgvtiService.turnos().filter(turno => this.coincideSala(turno, sala) && this.estaEnAtencion(turno)).length;
    }

    getEnEspera(sala: PgSalaResponseDto): number {
        return this.sgvtiService.turnos().filter(turno => this.coincideSala(turno, sala) && this.estaEnEspera(turno)).length;
    }

    getTurnosEnSala(sala: PgSalaResponseDto): PgTurnoResponseDto[] {
        return this.sgvtiService.turnos().filter(turno => this.coincideSala(turno, sala) && this.estaEnAtencion(turno));
    }

}
