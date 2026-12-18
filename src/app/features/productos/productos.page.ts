import { Component } from '@angular/core';
import { PlaceholderPage } from '../../shared/placeholder-page';

@Component({
  selector: 'app-productos-page',
  imports: [PlaceholderPage],
  template: `
    <app-placeholder-page
      title="Productos"
      description="Catálogo con búsqueda por nombre, alta, edición y baja lógica."
      phase="Fase 2"
    />
  `,
})
export class ProductosPage {}
