import { Component, input } from '@angular/core';
import { ReporteTopProductos } from '../../core/models';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { formatearCantidad, simboloUnidad } from '../../shared/unidad-venta';

/** Ranking numerado de productos más vendidos en el período seleccionado. */
@Component({
  selector: 'app-reportes-top-productos',
  imports: [MonedaPipe],
  template: `
    <section
      class="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      aria-label="Productos más vendidos"
    >
      <h2 class="text-lg font-bold text-stone-800">Productos más vendidos</h2>
      <p class="mt-1 text-sm text-stone-500">Por monto vendido en el período.</p>

      @if (error()) {
        <p
          class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
          role="alert"
        >
          {{ error() }}
        </p>
      } @else if (cargando()) {
        <p class="mt-4 text-sm text-stone-500">Cargando…</p>
      } @else if (top()?.productos?.length === 0) {
        <p class="mt-4 rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
          Todavía no hay productos vendidos en este período.
        </p>
      } @else if (top(); as reporte) {
        <ol class="mt-5 divide-y divide-stone-100">
          @for (
            producto of reporte.productos;
            track producto.producto_id + '-' + producto.unidad_venta;
            let ranking = $index
          ) {
            <li class="flex items-center gap-3 py-3">
              <span
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                [class.bg-brand-600]="ranking === 0"
                [class.text-white]="ranking === 0"
                [class.bg-stone-100]="ranking !== 0"
                [class.text-stone-600]="ranking !== 0"
              >
                {{ ranking + 1 }}
              </span>
              <span class="min-w-0 flex-1">
                <span class="block truncate font-semibold text-stone-800">{{
                  producto.nombre_producto
                }}</span>
                <span class="block text-xs text-stone-500">
                  Cantidad vendida: {{ formatearCantidad(producto.cantidad) }}
                  {{ simboloUnidad(producto.unidad_venta) }}
                </span>
              </span>
              <span class="font-bold text-stone-800">{{ producto.total | moneda }}</span>
            </li>
          }
        </ol>
      }
    </section>
  `,
})
export class ReportesTopProductos {
  readonly top = input<ReporteTopProductos | null>(null);
  readonly cargando = input.required<boolean>();
  readonly error = input<string | null>(null);

  protected readonly formatearCantidad = formatearCantidad;
  protected readonly simboloUnidad = simboloUnidad;
}
