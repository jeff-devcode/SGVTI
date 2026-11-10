import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { TurnosService } from '@/core/services/turnos.service';
import { SalasService } from '@/core/services/salas.service';
import { PgSalaResponseDto } from '@/core/models/sala.model';
import { PgTurnoResponseDto } from '@/core/models/turno.model';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';

@Component({
    selector: 'app-sgvti-salas',
    standalone: true,
    imports: [CommonModule, ButtonModule, TagModule, PageHeaderComponent],
    templateUrl: './salas.component.html'
})
export class SgvtiSalasComponent implements OnInit {
    cargando = false;

    constructor(
        public turnosService: TurnosService,
        public salasService: SalasService
    ) {}

    ngOnInit(): void {
        this.refrescar();
    }

    refrescar(): void {
        this.turnosService.listar().subscribe();
        this.cargando = true;
        this.salasService.listar(false).subscribe({
            next: () => (this.cargando = false),
            error: (error: unknown) => {
                this.cargando = false;
                console.error('Error al actualizar salas:', error);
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
