import { Component } from '@angular/core';
import { PlaceholderPage } from '../../shared/placeholder-page';

@Component({
  selector: 'app-pos-page',
  imports: [PlaceholderPage],
  template: `
    <app-placeholder-page
      title="POS — Nueva venta"
      description="Buscador por nombre, carrito y cobro con efectivo, tarjeta, transferencia o mixto."
      phase="Fase 3"
    />
  `,
})
export class PosPage {}
