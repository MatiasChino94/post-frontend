import { Component } from '@angular/core';
import { PlaceholderPage } from '../../shared/placeholder-page';

@Component({
  selector: 'app-registro-page',
  imports: [PlaceholderPage],
  template: `
    <app-placeholder-page
      title="Crear primer usuario"
      description="El registro solo está habilitado cuando todavía no existe ningún usuario."
      phase="Fase 1"
    />
  `,
})
export class RegistroPage {}
