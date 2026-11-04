import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-sgvti-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="grid p-fluid">
      <div class="col-12">
        <div class="card">
          <h2>Bienvenido al Sistema SGVTI</h2>
          <p>Este es tu nuevo panel de control. Selecciona una opción del menú lateral para comenzar.</p>
        </div>
      </div>
    </div>
  `
})
export class SgvtiDashboardComponent {}