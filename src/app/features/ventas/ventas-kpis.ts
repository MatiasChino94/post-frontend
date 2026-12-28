import { Component, input } from '@angular/core';
import { ResumenReportes } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

/** Tarjetas superiores de totales vendidos del rango (total, efectivo y transferencia). */
@Component({
  selector: 'app-ventas-kpis',
  imports: [AppIcon, MonedaPipe],
  template: `
    <div class="mt-6 grid gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-ink-300 bg-white p-5 shadow-sm">
        <p class="flex items-center justify-between text-sm font-bold text-stone-700">
          {{ esHoy() ? 'Total vendido hoy' : 'Total vendido en el rango' }}
          <app-icon name="calculator" class="h-5 w-5 text-stone-400" />
        </p>
        <p class="mt-2 text-3xl font-bold text-stone-800">
          {{ resumen()?.total | moneda }}
        </p>
        <p class="mt-1 text-sm text-stone-500">
          @if (resumen(); as r) {
            {{ r.cantidad_ventas }} venta(s) · Ticket promedio {{ r.ticket_promedio | moneda }}
          } @else {
            —
          }
        </p>
      </div>
      <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <p class="flex items-center justify-between text-sm font-bold text-stone-700">
          En Efectivo
          <app-icon name="cash" class="h-5 w-5 text-brand-700" />
        </p>
        <p class="mt-2 text-3xl font-bold text-brand-700">
          {{ resumen()?.por_metodo?.efectivo | moneda }}
        </p>
        <p class="mt-1 text-sm text-stone-500">
          @if (conteoEfectivo() !== null) {
            {{ conteoEfectivo() }} venta(s) solo en efectivo
          } @else {
            —
          }
        </p>
      </div>
      <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <p class="flex items-center justify-between text-sm font-bold text-stone-700">
          Por Transferencia
          <app-icon name="bank" class="h-5 w-5 text-ink-800" />
        </p>
        <p class="mt-2 text-3xl font-bold text-ink-800">
          {{ resumen()?.por_metodo?.transferencia | moneda }}
        </p>
        <p class="mt-1 text-sm text-stone-500">
          @if (conteoTransferencia() !== null) {
            {{ conteoTransferencia() }} venta(s) solo por transferencia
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
        No se pudieron cargar los totales: {{ error() }}
      </p>
    }
  `,
})
export class VentasKpis {
  readonly resumen = input<ResumenReportes | null>(null);
  readonly esHoy = input.required<boolean>();
  readonly conteoEfectivo = input<number | null>(null);
  readonly conteoTransferencia = input<number | null>(null);
  readonly error = input<string | null>(null);
}
