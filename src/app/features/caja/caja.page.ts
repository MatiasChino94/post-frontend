import { Component } from '@angular/core';
import { PlaceholderPage } from '../../shared/placeholder-page';

@Component({
  selector: 'app-caja-page',
  imports: [PlaceholderPage],
  template: `
    <app-placeholder-page
      title="Caja"
      description="Apertura y cierre de turno, movimientos de ingreso/egreso y arqueo."
      phase="Fase 2"
    />
  `,
})
export class CajaPage {}
