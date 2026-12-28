import { Component, input } from '@angular/core';
import { ResumenReportes } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

/** Tarjetas KPI del período: total vendido, cantidad, ticket promedio y anuladas. */
@Component({
  selector: 'app-reportes-kpis',
  imports: [AppIcon, MonedaPipe],
  template: `
    <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-2xl border border-ink-300 bg-white p-5 shadow-sm">
        <p class="flex items-center justify-between text-sm font-bold text-stone-700">
          Total vendido
          <app-icon name="calculator" class="h-5 w-5 text-stone-400" />
        </p>
        <p class="mt-2 text-3xl font-bold text-stone-800">{{ resumen()?.total | moneda }}</p>
        <p class="mt-1 text-sm text-stone-500">En el período elegido</p>
      </div>
      <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <p class="flex items-center justify-between text-sm font-bold text-stone-700">
          Cantidad de ventas
          <app-icon name="receipt" class="h-5 w-5 text-stone-400" />
        </p>
        <p class="mt-2 text-3xl font-bold text-stone-800">
          {{ resumen()?.cantidad_ventas ?? '—' }}
        </p>
        <p class="mt-1 text-sm text-stone-500">Ventas no anuladas</p>
      </div>
      <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <p class="flex items-center justify-between text-sm font-bold text-stone-700">
          Ticket promedio
          <app-icon name="tag" class="h-5 w-5 text-stone-400" />
        </p>
        <p class="mt-2 text-3xl font-bold text-stone-800">
          {{ resumen()?.ticket_promedio | moneda }}
        </p>
        <p class="mt-1 text-sm text-stone-500">Por venta concretada</p>
      </div>
      <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <p class="flex items-center justify-between text-sm font-bold text-stone-700">
          Anuladas en el período
          <app-icon name="x" class="h-5 w-5 text-stone-400" />
        </p>
        <p class="mt-2 text-3xl font-bold text-stone-800">
          @if (resumen(); as r) {
            {{ r.anuladas.cantidad }}
          } @else {
            —
          }
        </p>
        <p class="mt-1 text-sm text-stone-500">
          @if (resumen(); as r) {
            {{ r.anuladas.total | moneda }} que no suman al total
          } @else {
            —
          }
        </p>
      </div>
    </div>

    @if (error()) {
      <p
        class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
        role="alert"
      >
        No se pudo cargar el resumen: {{ error() }}
      </p>
    }
  `,
})
export class ReportesKpis {
  readonly resumen = input<ResumenReportes | null>(null);
  readonly error = input<string | null>(null);
}
