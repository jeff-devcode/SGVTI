import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { TagModule } from 'primeng/tag';
import { SelectModule } from 'primeng/select';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmationService, MessageService } from 'primeng/api';
import { FuncionariosService } from '@/core/services/funcionarios.service';
import { RolesService } from '@/core/services/roles.service';
import { SalasService } from '@/core/services/salas.service';
import { AuthService } from '@/core/auth/auth.service';
import { PgFuncionarioResponseDto, PgFuncionarioUpdateDto } from '@/core/models/funcionario.model';
import { PgRolResponseDto } from '@/core/models/rol.model';
import { PgSalaResponseDto } from '@/core/models/sala.model';
import { SesionesBuscarCedulaComponent } from '../sesion-buscar-cedula/sesion-buscar-cedula.component';
import { SesionFormComponent } from '../sesion-form/sesion-form.component';
import { getApiErrorMessage } from '@/core/http/error.util';
import { PageHeaderComponent } from '@/shared/components/page-header/page-header.component';

@Component({
    selector: 'app-sesiones-list',
    standalone: true,
    imports: [
        CommonModule,
        FormsModule,
        TableModule,
        ButtonModule,
        InputTextModule,
        IconFieldModule,
        InputIconModule,
        TagModule,
        SelectModule,
        DialogModule,
        TooltipModule,
        SesionesBuscarCedulaComponent,
        SesionFormComponent,
        PageHeaderComponent
    ],
    templateUrl: './sesiones-list.component.html'
})
export class SesionesListComponent implements OnInit {
    private funcionariosService = inject(FuncionariosService);
    private rolesService = inject(RolesService);
    private salasService = inject(SalasService);
    private authService = inject(AuthService);
    private confirmationService = inject(ConfirmationService);
    private messageService = inject(MessageService);

    cargando = signal<boolean>(false);
    funcionarios = signal<PgFuncionarioResponseDto[]>([]);
    roles = signal<PgRolResponseDto[]>([]);
    salas = signal<PgSalaResponseDto[]>([]);

    filtroTexto = signal('');
    filtroRolId = signal<number | null>(null);
    filtroSalaId = signal<number | null>(null);

    modalNuevoVisible: boolean = false;
    modalEdicionVisible: boolean = false;
    modalRestablecimientoVisible = false;
    funcionarioRestablecido = '';
    readonly contrasenaTemporal = AuthService.DEFAULT_RESET_PASSWORD;
    funcionarioSeleccionado: PgFuncionarioResponseDto | null = null;

    // Filtro reactivo en cliente
    funcionariosFiltrados = computed(() => {
        let lista = this.funcionarios();
        const texto = this.normalizarTexto(this.filtroTexto());

        if (texto) {
            lista = lista.filter(f => {
                const campos = [
                    f.cedulaCompleta,
                    f.snacionalidad,
                    f.ncedulaIdent,
                    f.nombreCompleto,
                    f.sprimerNombre,
                    f.ssegundoNombre,
                    f.sprimerApellido,
                    f.ssegundoApellido,
                    f.nombreRol,
                    f.nombreSala
                ];
                return campos.some(valor => this.normalizarTexto(String(valor ?? '')).includes(texto));
            });
        }

        const rolId = this.filtroRolId();
        if (rolId !== null) {
            lista = lista.filter(f => Number(f.rolId) === Number(rolId));
        }

        const salaId = this.filtroSalaId();
        if (salaId !== null) {
            lista = lista.filter(f => Number(f.salaId) === Number(salaId));
        }

        return lista;
    });

    opcionesFiltroRol = computed(() => {
        const opts = [{ label: 'Todos los roles', value: null as number | null }];
        for (const r of this.roles()) {
            opts.push({ label: r.sdescripcion || `Rol #${r.idRol}`, value: Number(r.idRol) });
        }
        return opts;
    });

    opcionesFiltroSala = computed(() => {
        const opts = [{ label: 'Todas las salas', value: null as number | null }];
        for (const s of this.salas()) {
            opts.push({ label: s.snombre || `Sala #${s.idSala}`, value: Number(s.idSala) });
        }
        return opts;
    });

    ngOnInit(): void {
        this.cargarDatos();
        this.cargarCatalogos();
    }

    cargarDatos(): void {
        this.cargando.set(true);
        this.funcionariosService.listar(false).subscribe({
            next: (data) => {
                this.funcionarios.set(data || []);
                this.cargando.set(false);
            },
            error: (err) => {
                this.cargando.set(false);
                const mensaje = getApiErrorMessage(err, 'Error al cargar el listado de funcionarios.');
                this.messageService.add({
                    severity: 'error',
                    summary: 'Error',
                    detail: mensaje
                });
            }
        });
    }

    private cargarCatalogos(): void {
        this.rolesService.listar().subscribe({
            next: (data) => this.roles.set(data || []),
            error: (err) => console.error('Error al cargar roles:', err)
        });

        this.salasService.listar(false).subscribe({
            next: (data) => this.salas.set(data || []),
            error: (err) => console.error('Error al cargar salas:', err)
        });
    }

    limpiarFiltros(): void {
        this.filtroTexto.set('');
        this.filtroRolId.set(null);
        this.filtroSalaId.set(null);
    }

    private normalizarTexto(valor: string): string {
        return valor
            .trim()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLocaleLowerCase();
    }

    getRolSeverity(nombreRol?: string): 'info' | 'success' | 'warn' | 'danger' | 'secondary' {
        if (!nombreRol) return 'secondary';
        const r = nombreRol.toLowerCase();
        if (r.includes('admin')) return 'danger';
        if (r.includes('coordinador')) return 'warn';
        if (r.includes('funcionario')) return 'info';
        if (r.includes('receptor')) return 'success';
        return 'secondary';
    }

    esAccionRestringida(f: PgFuncionarioResponseDto): boolean {
        const currentRole = this.authService.userRole()?.toLowerCase();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRole === 'coordinador') {
            // No puede modificarse a sí mismo
            if (f.idFuncionario === currentUserId) return true;
            // No puede modificar administradores
            if (f.nombreRol?.toLowerCase() === 'administrador') return true;
        }

        return false;
    }

    obtenerTooltipRestriccion(f: PgFuncionarioResponseDto, accion: string): string {
        const currentRole = this.authService.userRole()?.toLowerCase();
        const currentUserId = this.authService.currentUser()?.idFuncionario;

        if (currentRole === 'coordinador') {
            if (f.idFuncionario === currentUserId) {
                return 'No puedes modificar tu propia cuenta';
            }
            if (f.nombreRol?.toLowerCase() === 'administrador') {
                return 'No tienes permisos sobre cuentas Administrador';
            }
        }

        return accion;
    }

    puedeRestablecerContrasena(): boolean {
        return this.authService.isAdmin();
    }

    abrirModalNuevo(): void {
        this.modalNuevoVisible = true;
    }

    cerrarModalNuevo(): void {
        this.modalNuevoVisible = false;
    }

    abrirModalEdicion(f: PgFuncionarioResponseDto): void {
        this.funcionarioSeleccionado = { ...f };
        this.modalEdicionVisible = true;
    }

    confirmarToggleEstado(f: PgFuncionarioResponseDto): void {
        if (!f.idFuncionario || this.esAccionRestringida(f)) return;

        const nuevoEstado = !f.benabled;
        const accion = nuevoEstado ? 'habilitar' : 'inhabilitar';
        const nombre = f.nombreCompleto || `${f.sprimerNombre} ${f.sprimerApellido}`;
        const dto: PgFuncionarioUpdateDto = {
            sprimerNombre: f.sprimerNombre,
            ssegundoNombre: f.ssegundoNombre ?? null,
            sprimerApellido: f.sprimerApellido,
            ssegundoApellido: f.ssegundoApellido ?? null,
            rolId: f.rolId,
            salaId: f.salaId,
            benabled: nuevoEstado
        };

        this.confirmationService.confirm({
            message: `¿Está seguro de que desea ${accion} la cuenta de "${nombre}" (${f.cedulaCompleta})?`,
            header: `Confirmar ${nuevoEstado ? 'Habilitación' : 'Inhabilitación'}`,
            icon: nuevoEstado ? 'pi pi-check-circle text-green-500' : 'pi pi-exclamation-triangle text-red-500',
            acceptLabel: nuevoEstado ? 'Sí, Habilitar' : 'Sí, Inhabilitar',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: nuevoEstado ? 'p-button-success' : 'p-button-danger',
            rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
            accept: () => {
                this.funcionariosService.actualizar(f.idFuncionario!, dto).subscribe({
                    next: (actualizado) => {
                        this.messageService.add({
                            severity: 'success',
                            summary: 'Estado Actualizado',
                            detail: `La cuenta de ${nombre} ha sido ${nuevoEstado ? 'habilitada' : 'inhabilitada'}.`
                        });
                        this.cargarDatos();
                    },
                    error: (err) => {
                        const detalle = getApiErrorMessage(err, 'No se pudo actualizar el estado de la cuenta.');
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error',
                            detail: detalle
                        });
                    }
                });
            }
        });
    }

    confirmarRestablecerContrasena(f: PgFuncionarioResponseDto): void {
        if (!this.authService.isAdmin() || !f.idFuncionario) return;

        const nombre = f.nombreCompleto || `${f.sprimerNombre ?? ''} ${f.sprimerApellido ?? ''}`.trim();
        this.confirmationService.confirm({
            message: `Se restablecerá la contraseña de "${nombre}" (${f.cedulaCompleta || 'sin documento'}). El sistema te asignará la contraseña predeterminada. ¿Deseas continuar?`,
            header: 'Confirmar restablecimiento de contraseña',
            icon: 'pi pi-exclamation-triangle text-amber-500',
            acceptLabel: 'Sí, restablecer',
            rejectLabel: 'Cancelar',
            acceptButtonStyleClass: 'p-button-warn',
            rejectButtonStyleClass: 'p-button-outlined p-button-secondary',
            accept: () => {
                this.funcionariosService.restablecerContrasena(f.idFuncionario!).subscribe({
                    next: resultado => {
                        if (!resultado.success) {
                            this.messageService.add({
                                severity: 'error',
                                summary: 'No se pudo restablecer',
                                detail: resultado.mensaje || 'El sistema no pudo restablecer la contraseña.'
                            });
                            return;
                        }

                        this.messageService.add({
                            severity: 'success',
                            summary: 'Contraseña restablecida',
                            detail: resultado.mensaje || `Se restableció la contraseña de ${resultado.nombreCompleto || nombre}.`
                        });
                        this.funcionarioRestablecido = resultado.nombreCompleto || nombre;
                        this.modalRestablecimientoVisible = true;
                    },
                    error: err => {
                        this.messageService.add({
                            severity: 'error',
                            summary: 'Error al restablecer',
                            detail: getApiErrorMessage(err, 'No se pudo restablecer la contraseña.')
                        });
                    }
                });
            }
        });
    }

    onNuevoFuncionarioRegistrado(nuevo: any): void {
        this.cerrarModalNuevo();
        this.cargarDatos();
    }

    onFuncionarioActualizado(actualizado: PgFuncionarioResponseDto): void {
        this.modalEdicionVisible = false;
        this.cerrarModalNuevo();
        this.cargarDatos();
    }
}
