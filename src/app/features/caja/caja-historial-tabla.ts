import { Component, input, output } from '@angular/core';
import { CajaHistorial } from '../../core/models';
import { Paginador } from '../../shared/paginador';
import { FechaCortaPipe, FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { clasesDiferencia } from './caja-diferencia';

/** Tabla paginada de turnos de caja cerrados con su arqueo. */
@Component({
  selector: 'app-caja-historial-tabla',
  imports: [Paginador, MonedaPipe, FechaCortaPipe, FechaHoraPipe],
  template: `
    <section
      aria-label="Historial de cajas cerradas"
      class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
    >
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold text-stone-800">Historial de turnos cerrados</h2>
          <p class="mt-1 text-sm text-stone-500">
            Cada cierre con su arqueo: esperado, contado y diferencia.
          </p>
        </div>
        <app-paginador
          [pagina]="pagina()"
          [totalPaginas]="totalPaginas()"
          [deshabilitado]="cargando()"
          [compacto]="true"
          ariaLabel="Paginación de historial de cajas"
          (paginaCambiada)="paginaCambiada.emit($event)"
        />
      </div>

      @if (cargando()) {
        <p class="mt-5 text-sm text-stone-500">Cargando historial…</p>
      } @else if (error()) {
        <p
          class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
          role="alert"
        >
          {{ error() }}
        </p>
      } @else if (historial().length === 0) {
        <p class="mt-5 rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
          Todavía no hay turnos cerrados para mostrar.
        </p>
      } @else {
        <div class="mt-5 overflow-x-auto">
          <table class="w-full min-w-160 text-left text-sm">
            <thead>
              <tr
                class="border-b border-stone-200 text-xs tracking-wide text-stone-500 uppercase"
              >
                <th class="py-2 pr-3 font-semibold">Cierre</th>
                <th class="py-2 pr-3 font-semibold">Ventas</th>
                <th class="py-2 pr-3 font-semibold">Total vendido</th>
                <th class="py-2 pr-3 font-semibold">Efectivo esperado</th>
                <th class="py-2 pr-3 font-semibold">Contado</th>
                <th class="py-2 font-semibold">Diferencia</th>
              </tr>
            </thead>
            <tbody>
              @for (c of historial(); track c.id) {
                <tr class="border-b border-stone-100 last:border-0">
                  <td class="py-3 pr-3">
                    <span class="font-medium text-stone-800">{{
                      c.fecha_cierre | fechaHora
                    }}</span>
                    <span class="block text-xs text-stone-500">
                      Abierta {{ c.fecha_apertura | fechaCorta }}
                      @if (c.usuario_apertura) {
                        · {{ c.usuario_apertura }}
                      }
                      @if (c.usuario_cierre) {
                        → {{ c.usuario_cierre }}
                      }
                    </span>
                  </td>
                  <td class="py-3 pr-3 text-stone-700">{{ c.cantidad_ventas }}</td>
                  <td class="py-3 pr-3 font-medium text-stone-800">
                    {{ c.total_vendido | moneda }}
                  </td>
                  <td class="py-3 pr-3 text-stone-700">{{ c.efectivo_esperado | moneda }}</td>
                  <td class="py-3 pr-3 text-stone-700">{{ c.monto_cierre_real | moneda }}</td>
                  <td class="py-3">
                    <span
                      class="inline-flex rounded-full px-2.5 py-1 text-xs font-bold"
                      [class]="clasesDiferencia(c.diferencia)"
                    >
                      {{ c.diferencia | moneda }}
                    </span>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class CajaHistorialTabla {
  readonly historial = input.required<readonly CajaHistorial[]>();
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();
  readonly cargando = input.required<boolean>();
  readonly error = input<string | null>(null);

  readonly paginaCambiada = output<number>();

  protected readonly clasesDiferencia = clasesDiferencia;
}
