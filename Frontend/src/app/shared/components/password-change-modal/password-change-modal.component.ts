import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { AuthService } from '@/core/auth/auth.service';

/**
 * Aviso obligatorio de cambio de contraseña cuando la cuenta aún usa
 * la contraseña temporal asignada por el administrador.
 */
@Component({
    selector: 'app-password-change-modal',
    standalone: true,
    imports: [CommonModule, RouterModule, DialogModule, ButtonModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-dialog
            [visible]="visible()"
            [modal]="true"
            [closable]="false"
            [closeOnEscape]="false"
            [draggable]="false"
            [resizable]="false"
            [style]="{ width: '92vw', maxWidth: '520px' }"
            header="Acción requerida: cambie su contraseña">
            <div class="flex flex-col items-center gap-4 py-2 text-center">
                <span
                    class="flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300">
                    <i class="pi pi-shield text-3xl"></i>
                </span>

                <div>
                    <h2 class="mb-1 text-lg font-bold text-surface-900 dark:text-surface-0">
                        Su cuenta usa la contraseña predeterminada
                    </h2>
                    <p class="m-0 text-sm text-muted-color">
                        Por medidas de seguridad, es obligatorio cambiar la contraseña temporal antes de continuar
                        usando el sistema. La nueva contraseña debe tener al menos 6 caracteres, una mayúscula,
                        una minúscula y un número.
                    </p>
                </div>

                <div
                    class="w-full rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    <i class="pi pi-exclamation-triangle mr-1"></i>
                    No comparta su contraseña y evite reutilizar claves de otros servicios.
                </div>
            </div>

            <ng-template #footer>
                <p-button
                    label="Cambiar contraseña ahora"
                    icon="pi pi-key"
                    styleClass="w-full justify-center font-bold"
                    (onClick)="irACambiarContrasena()" />
            </ng-template>
        </p-dialog>
    `
})
export class PasswordChangeModalComponent {
    private readonly authService = inject(AuthService);
    private readonly router = inject(Router);

    private readonly url = signal(this.router.url);

    readonly visible = computed(
        () => this.authService.mustChangePassword() && !this.url().includes('cambiar-contrasena')
    );

    constructor() {
        this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(event => {
            this.url.set((event as NavigationEnd).urlAfterRedirects);
        });
    }

    irACambiarContrasena(): void {
        this.router.navigate(['/sgvti/cambiar-contrasena']);
    }
}
