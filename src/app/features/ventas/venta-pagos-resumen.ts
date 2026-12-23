import { Component, input } from '@angular/core';
import { VentaPago } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { textoMetodoPago } from '../../shared/metodo-pago';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

/**
 * Resumen visual de los pagos de una venta, pensado para lectura rápida y cómoda:
 * separa claramente el efectivo recibido, el vuelto entregado y lo que entró en caja.
 */
@Component({
  selector: 'app-venta-pagos-resumen',
  imports: [AppIcon, MonedaPipe],
  template: `
    <div class="mt-6 rounded-2xl border border-stone-200 bg-stone-50 p-5">
      <h3 class="text-base font-bold text-stone-800">Resumen del pago</h3>

      <ul class="mt-3 flex flex-col gap-3">
        @for (pago of pagos(); track $index) {
          @if (pago.metodo === 'efectivo') {
            <li class="rounded-xl border border-brand-200 bg-white p-4">
              <div class="flex items-center gap-2 text-base font-bold text-brand-800">
                <app-icon name="cash" class="h-5 w-5" />
                Pago en efectivo
              </div>

              <div class="mt-3 flex flex-col gap-2">
                @if (pago.monto_recibido !== null) {
                  <div
                    class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-stone-50 px-3.5 py-2.5"
                  >
                    <span class="text-base font-medium text-stone-700">Recibido del cliente</span>
                    <span class="text-xl font-bold text-stone-900 tabular-nums">
                      {{ pago.monto_recibido | moneda }}
                    </span>
                  </div>
                  <div
                    class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-accent-400/40 bg-accent-100/70 px-3.5 py-2.5"
                  >
                    <span class="text-base font-semibold text-peach-800">Vuelto entregado</span>
                    <span class="text-xl font-bold text-peach-800 tabular-nums">
                      {{ pago.vuelto | moneda }}
                    </span>
                  </div>
                }
                <div
                  class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-brand-200 bg-brand-50 px-3.5 py-3"
                >
                  <span class="text-base font-bold text-brand-900">Entró en efectivo</span>
                  <span class="text-2xl font-extrabold text-brand-800 tabular-nums">
                    {{ pago.monto | moneda }}
                  </span>
                </div>
              </div>
            </li>
          } @else {
            <li
              class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-200 bg-white p-4"
            >
              <span class="flex items-center gap-2 text-base font-bold text-ink-900">
                <app-icon [name]="pago.metodo === 'transferencia' ? 'bank' : 'grid'" class="h-5 w-5" />
                {{ textoMetodoPago(pago.metodo) }}
              </span>
              <span class="text-2xl font-extrabold text-ink-800 tabular-nums">
                {{ pago.monto | moneda }}
              </span>
            </li>
          }
        }
      </ul>

      <div
        class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink-200 bg-ink-50 px-4 py-3.5"
      >
        <span class="text-lg font-bold text-ink-900">Total de la venta</span>
        <span
          class="text-3xl font-extrabold text-ink-900 tabular-nums"
          [class.line-through]="anulada()"
        >
          {{ total() | moneda }}
        </span>
      </div>
    </div>
  `,
})
export class VentaPagosResumen {
  readonly pagos = input.required<readonly VentaPago[]>();
  readonly total = input.required<number>();
  readonly anulada = input(false);

  protected readonly textoMetodoPago = textoMetodoPago;
}
