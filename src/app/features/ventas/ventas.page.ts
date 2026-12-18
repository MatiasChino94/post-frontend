import { Component } from '@angular/core';
import { PlaceholderPage } from '../../shared/placeholder-page';

@Component({
  selector: 'app-ventas-page',
  imports: [PlaceholderPage],
  template: `
    <app-placeholder-page
      title="Ventas"
      description="Historial de ventas con filtros por fecha y método de pago, y detalle de cada venta."
      phase="Fase 4"
    />
  `,
})
export class VentasPage {}
