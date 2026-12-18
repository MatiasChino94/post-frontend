import { Component } from '@angular/core';
import { PlaceholderPage } from '../../shared/placeholder-page';

@Component({
  selector: 'app-reportes-page',
  imports: [PlaceholderPage],
  template: `
    <app-placeholder-page
      title="Reportes"
      description="Totales, ticket promedio, ventas por día y productos más vendidos."
      phase="Fase 4"
    />
  `,
})
export class ReportesPage {}
