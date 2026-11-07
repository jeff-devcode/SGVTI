import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { SgvtiService } from '../services/sgvti.service';
import { PgTurnoResponseDto, PgSalaResponseDto } from '../models/sgvti.models';

interface SalaVistaInfo {
    idSala?: number;
    nombre: string;
    piso: string;
    capacidad: number;
    responsable: string;
    descripcion: string;
}

@Component({
    selector: 'app-sgvti-salas',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        ButtonModule,
        TagModule
    ],
    template: `
        <div class="card">
            <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <div>
                    <div class="flex items-center gap-2 mb-1">
                        <i class="pi pi-building text-primary text-2xl"></i>
                        <h1 class="text-2xl font-bold text-surface-900 dark:text-surface-0 m-0">Salas y Espacios de Atención</h1>
                    </div>
                    <p class="text-muted-color m-0 text-sm">
                        Monitoreo de afluencia y atención en tiempo real según los turnos de la API SRCV.
                    </p>
                </div>
                <p-button 
                    label="Refrescar" 
                    icon="pi pi-refresh" 
                    severity="secondary" 
                    [outlined]="true"
                    (onClick)="refrescar()" />
            </div>

            <!-- Grid de Salas -->
            <div class="grid grid-cols-12 gap-6">
                <div *ngFor="let sala of salasVisuales" class="col-span-12 md:col-span-6 xl:col-span-4">
                    <div class="border border-surface-200 dark:border-surface-700 rounded-2xl p-5 bg-surface-0 dark:bg-surface-900 shadow-sm flex flex-col justify-between h-full hover:border-primary/50 transition-all">
                        
                        <div>
                            <!-- Header de la tarjeta -->
                            <div class="flex justify-between items-start mb-3">
                                <div>
                                    <h3 class="text-lg font-bold text-surface-900 dark:text-surface-0 mb-1">
                                        {{ sala.nombre }}
                                    </h3>
                                    <span class="text-xs text-muted-color flex items-center gap-1">
                                        <i class="pi pi-map-marker text-[10px]"></i> {{ sala.piso }}
                                    </span>
                                </div>
                                <p-tag 
                                    [value]="getOcupacion(sala) > 0 ? 'En Atención' : 'Disponible'" 
                                    [severity]="getOcupacion(sala) > 0 ? 'success' : 'info'" />
                            </div>

                            <!-- Descripción -->
                            <p class="text-xs text-muted-color mb-4 line-clamp-2">
                                {{ sala.descripcion }}
                            </p>

                            <!-- Indicador de Turnos Atendidos / En Proceso -->
                            <div class="bg-surface-50 dark:bg-surface-800 p-3 rounded-xl border border-surface-100 dark:border-surface-700/60 mb-4">
                                <div class="flex justify-between items-center text-xs font-medium mb-1.5">
                                    <span class="text-muted-color">Turnos hoy:</span>
                                    <span class="font-bold text-surface-900 dark:text-surface-0">
                                        {{ getTotalTurnosSala(sala) }} turnos asignados
                                    </span>
                                </div>
                                <div class="text-xs flex justify-between text-muted-color">
                                    <span>En atención ahora: <strong class="text-emerald-600">{{ getOcupacion(sala) }}</strong></span>
                                    <span>En espera: <strong class="text-amber-600">{{ getEnEspera(sala) }}</strong></span>
                                </div>
                            </div>

                            <!-- Responsable -->
                            <div class="text-xs text-surface-700 dark:text-surface-300 flex items-center gap-1.5 mb-3">
                                <i class="pi pi-user text-muted-color text-[11px]"></i>
                                <span><strong>Responsable:</strong> {{ sala.responsable }}</span>
                            </div>
                        </div>

                        <!-- Turnos actualmente en la sala -->
                        <div class="border-t border-surface-100 dark:border-surface-800 pt-3">
                            <span class="text-[11px] font-semibold text-muted-color uppercase block mb-1.5">
                                Turnos en curso en esta sala:
                            </span>
                            <div *ngIf="getTurnosEnSala(sala).length > 0; else sinTurnos" class="space-y-1">
                                <div *ngFor="let t of getTurnosEnSala(sala)" class="text-xs flex justify-between items-center bg-surface-50 dark:bg-surface-800/40 p-1.5 rounded">
                                    <span class="font-medium text-surface-800 dark:text-surface-200 truncate">
                                        {{ t.nombreVisitante }}
                                    </span>
                                    <span class="font-mono text-xs text-primary font-bold">
                                        {{ t.scodigo || ('#' + t.idTurno) }}
                                    </span>
                                </div>
                            </div>
                            <ng-template #sinTurnos>
                                <span class="text-xs text-muted-color italic">No hay ciudadanos en atención actualmente.</span>
                            </ng-template>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `
})
export class SgvtiSalasComponent implements OnInit {
    salasVisuales: SalaVistaInfo[] = [
        {
            idSala: 1,
            nombre: 'Sala 01 - Asuntos Individuales',
            piso: 'Piso 1 - Módulo A',
            capacidad: 8,
            responsable: 'Lic. Andrea Gutiérrez',
            descripcion: 'Atención individual para reclamos laborales, asesorías de contratos y liquidaciones.'
        },
        {
            idSala: 2,
            nombre: 'Sala 02 - Reclamos',
            piso: 'Piso 1 - Módulo B',
            capacidad: 10,
            responsable: 'Abg. Roberto Carrillo',
            descripcion: 'Recepción formal de reclamos, citaciones y expedientes de mediación laboral.'
        },
        {
            idSala: 3,
            nombre: 'Sala 03 - Asesoría Colectiva',
            piso: 'Piso 2 - Ala Norte',
            capacidad: 15,
            responsable: 'Dr. Fernando Medina',
            descripcion: 'Reuniones sindicales, asesoría a comités de trabajadores y convenios colectivos.'
        },
        {
            idSala: 4,
            nombre: 'Sala TI - Servidores & Infraestructura',
            piso: 'Piso 2 - Ala Sur',
            capacidad: 6,
            responsable: 'Ing. Carlos Mendoza (Gerente TI)',
            descripcion: 'Soporte técnico, acceso a servidores y mantenimiento perimetral.'
        },
        {
            idSala: 5,
            nombre: 'Oficina de Recursos Humanos',
            piso: 'Piso 3 - Edificio Central',
            capacidad: 5,
            responsable: 'Dra. Andrea Morales',
            descripcion: 'Atención a aspirantes, reclutamiento y gestión de personal.'
        },
        {
            idSala: 6,
            nombre: 'Auditorio Central',
            piso: 'Planta Baja',
            capacidad: 60,
            responsable: 'Coordinación General',
            descripcion: 'Capacitaciones públicas, foros laborales y asambleas generales.'
        }
    ];

    constructor(public sgvtiService: SgvtiService) {}

    ngOnInit(): void {
        this.refrescar();
    }

    refrescar(): void {
        this.sgvtiService.cargarTurnos();
        this.sgvtiService.cargarSalas(true).subscribe(salasApi => {
            if (salasApi && salasApi.length > 0) {
                // Combinar con las salas de la API
                const mapeadas: SalaVistaInfo[] = salasApi.map((s, idx) => {
                    const existente = this.salasVisuales.find(sv => sv.idSala === s.idSala || sv.nombre === s.snombre);
                    return {
                        idSala: s.idSala,
                        nombre: s.snombre || `Sala #${s.idSala}`,
                        piso: existente?.piso || `Piso ${(idx % 3) + 1}`,
                        capacidad: existente?.capacidad || 10,
                        responsable: existente?.responsable || 'Funcionario Asignado',
                        descripcion: s.sdescripcion || existente?.descripcion || 'Sala de atención al ciudadano.'
                    };
                });
                this.salasVisuales = mapeadas;
            }
        });
    }

    private coincideSala(t: PgTurnoResponseDto, sala: SalaVistaInfo): boolean {
        if (sala.idSala && t.salaId === sala.idSala) return true;
        if (sala.nombre && t.nombreSala === sala.nombre) return true;
        return false;
    }

    getOcupacion(sala: SalaVistaInfo): number {
        return this.sgvtiService.turnos().filter(t => this.coincideSala(t, sala) && t.estado === 'EnAtencion').length;
    }

    getEnEspera(sala: SalaVistaInfo): number {
        return this.sgvtiService.turnos().filter(t => this.coincideSala(t, sala) && t.estado === 'EnEspera').length;
    }

    getTotalTurnosSala(sala: SalaVistaInfo): number {
        return this.sgvtiService.turnos().filter(t => this.coincideSala(t, sala)).length;
    }

    getTurnosEnSala(sala: SalaVistaInfo): PgTurnoResponseDto[] {
        return this.sgvtiService.turnos().filter(t => this.coincideSala(t, sala) && t.estado === 'EnAtencion');
    }
}
