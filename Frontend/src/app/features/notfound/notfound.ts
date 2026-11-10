import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';

@Component({
    selector: 'app-notfound',
    standalone: true,
    imports: [RouterModule, ButtonModule],
    template: `
        <div class="flex min-h-screen items-center justify-center overflow-hidden bg-surface-50 p-4 dark:bg-surface-950">
            <div class="flex max-w-lg flex-col items-center justify-center text-center">
                <div class="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-primary/10 text-primary">
                    <i class="pi pi-compass text-5xl"></i>
                </div>
                <span class="text-primary font-bold text-3xl">404</span>
                <h1 class="m-0 mt-2 text-3xl font-bold text-surface-900 dark:text-surface-0 lg:text-4xl">
                    Página no encontrada
                </h1>
                <p class="mt-3 mb-8 text-surface-600 dark:text-surface-300">
                    La página que busca no existe o fue movida. Verifique la dirección o regrese al panel principal.
                </p>
                <p-button label="Volver al inicio" icon="pi pi-home" routerLink="/" />
            </div>
        </div>
    `
})
export class Notfound {}
