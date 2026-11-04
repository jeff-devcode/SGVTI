import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { CheckboxModule } from 'primeng/checkbox';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sgvti-login',
  standalone: true,
  imports: [CommonModule, FormsModule, ButtonModule, InputTextModule, PasswordModule, CheckboxModule],
  template: `
    <div class="flex align-items-center justify-content-center min-h-screen bg-gray-100">
  <div class="surface-card p-5 shadow-2 border-round w-full lg:w-6 xl:w-4">
    <div class="text-center mb-5">
      <div class="text-900 text-3xl font-medium mb-3">SGVTI</div>
      <span class="text-600 font-medium line-height-3">Ingrese sus credenciales para continuar</span>
    </div>

    <div>
      <label for="username" class="block text-900 font-medium mb-2">Usuario</label>
      <input id="username" type="text" pInputText class="w-full mb-3" [(ngModel)]="username" />

      <label for="password" class="block text-900 font-medium mb-2">Contraseña</label>
      <p-password id="password" [(ngModel)]="password" [toggleMask]="true" styleClass="w-full mb-3" inputStyleClass="w-full"></p-password>

      <div class="flex align-items-center justify-content-between mb-6">
        <div class="flex align-items-center">
          <p-checkbox id="rememberme" [(ngModel)]="checked" binary class="mr-2"></p-checkbox>
          <label for="rememberme">Recordarme</label>
        </div>
        <a class="font-medium no-underline ml-2 text-blue-500 cursor-pointer">¿Olvidó su contraseña?</a>
      </div>

      <button pButton pRipple label="Iniciar Sesión" class="w-full" (click)="onLogin()"></button>
    </div>
  </div>
</div>
  `
})
export class SgvtiLoginComponent {
  username: string = '';
  password: string = '';
  checked: boolean = false;

  constructor(private router: Router) {}

  onLogin() {
    // Aquí conectaremos con Laravel después.
    // Por ahora, si escribe algo, lo pasamos al dashboard.
    if (this.username && this.password) {
      this.router.navigate(['/sgvti/dashboard']);
    }
  }
}