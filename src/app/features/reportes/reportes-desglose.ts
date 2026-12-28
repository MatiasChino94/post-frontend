import { Component, computed, input } from '@angular/core';
import { ReportePorDia, ResumenReportes } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaCortaPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

/** Paneles con barras CSS: desglose por método de pago y evolución por día. */
@Component({
  selector: 'app-reportes-desglose',
  imports: [AppIcon, MonedaPipe, FechaCortaPipe],
  template: `
    <div class="mt-6 grid items-start gap-6 lg:grid-cols-2">
      <section
        class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        aria-label="Ventas por método de pago"
      >
        <h2 class="text-lg font-bold text-stone-800">Por método de pago</h2>
        <p class="mt-1 text-sm text-stone-500">
          Montos cobrados (las ventas mixtas suman su parte en cada medio).
        </p>

        @if (errorResumen()) {
          <p class="mt-4 text-sm text-danger-700">Sin datos por método.</p>
        } @else if (cargandoResumen()) {
          <p class="mt-4 text-sm text-stone-500">Cargando…</p>
        } @else if (resumen(); as r) {
          <ul class="mt-5 flex flex-col gap-4">
            <li>
              <div class="flex items-center justify-between gap-3 text-sm">
                <span class="flex items-center gap-2 font-semibold text-stone-800">
                  <app-icon name="cash" class="h-4 w-4 text-brand-700" /> Efectivo
                </span>
                <span class="font-bold text-stone-800">{{ r.por_metodo.efectivo | moneda }}</span>
              </div>
              <div class="mt-1.5 h-3 overflow-hidden rounded-full bg-stone-100">
                <div
                  class="h-full rounded-full bg-brand-600"
                  [style.width.%]="porcentaje(r.por_metodo.efectivo, r.total)"
                ></div>
              </div>
            </li>
            <li>
              <div class="flex items-center justify-between gap-3 text-sm">
                <span class="flex items-center gap-2 font-semibold text-stone-800">
                  <app-icon name="bank" class="h-4 w-4 text-ink-800" /> Transferencia
                </span>
                <span class="font-bold text-stone-800">{{
                  r.por_metodo.transferencia | moneda
                }}</span>
              </div>
              <div class="mt-1.5 h-3 overflow-hidden rounded-full bg-stone-100">
                <div
                  class="h-full rounded-full bg-ink-800"
                  [style.width.%]="porcentaje(r.por_metodo.transferencia, r.total)"
                ></div>
              </div>
            </li>
            @if (r.por_metodo.tarjeta > 0) {
              <li>
                <div class="flex items-center justify-between gap-3 text-sm">
                  <span class="flex items-center gap-2 font-semibold text-stone-800">
                    <app-icon name="grid" class="h-4 w-4 text-stone-400" /> Otro medio
                  </span>
                  <span class="font-bold text-stone-800">{{ r.por_metodo.tarjeta | moneda }}</span>
                </div>
                <div class="mt-1.5 h-3 overflow-hidden rounded-full bg-stone-100">
                  <div
                    class="h-full rounded-full bg-stone-400"
                    [style.width.%]="porcentaje(r.por_metodo.tarjeta, r.total)"
                  ></div>
                </div>
              </li>
            }
          </ul>
        }
      </section>

      <section
        class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        aria-label="Ventas por día"
      >
        <h2 class="text-lg font-bold text-stone-800">Ventas por día</h2>
        <p class="mt-1 text-sm text-stone-500">Total vendido cada día del período.</p>

        @if (errorPorDia()) {
          <p
            class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            role="alert"
          >
            {{ errorPorDia() }}
          </p>
        } @else if (cargandoPorDia()) {
          <p class="mt-4 text-sm text-stone-500">Cargando…</p>
        } @else if (porDia()?.dias?.length === 0) {
          <p class="mt-4 rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
            Sin ventas en este período.
          </p>
        } @else if (porDia(); as reporte) {
          <ul class="mt-5 flex flex-col gap-3">
            @for (dia of reporte.dias; track dia.dia) {
              <li>
                <div class="flex items-center justify-between gap-3 text-sm">
                  <span class="font-semibold text-stone-800">
                    {{ dia.dia | fechaCorta }}
                    <span class="ml-1 font-normal text-stone-500"
                      >({{ dia.cantidad_ventas }} venta(s))</span
                    >
                  </span>
                  <span class="font-bold text-stone-800">{{ dia.total | moneda }}</span>
                </div>
                <div class="mt-1 h-2.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    class="h-full rounded-full bg-brand-500"
                    [style.width.%]="porcentaje(dia.total, maximoPorDia())"
                  ></div>
                </div>
              </li>
            }
          </ul>
        }
      </section>
    </div>
  `,
})
export class ReportesDesglose {
  readonly resumen = input<ResumenReportes | null>(null);
  readonly porDia = input<ReportePorDia | null>(null);
  readonly cargandoResumen = input.required<boolean>();
  readonly cargandoPorDia = input.required<boolean>();
  readonly errorResumen = input<string | null>(null);
  readonly errorPorDia = input<string | null>(null);

  protected readonly maximoPorDia = computed(
    () => this.porDia()?.dias.reduce((maximo, dia) => Math.max(maximo, dia.total), 0) ?? 0,
  );

  protected porcentaje(valor: number, base: number): number {
    if (!base || base <= 0) return 0;
    return Math.round((valor / base) * 1000) / 10;
  }
}
