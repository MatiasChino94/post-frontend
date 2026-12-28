import { Component, input, output } from '@angular/core';
import { VentaResumen } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { clasesMetodoPago, textoMetodoPago } from '../../shared/metodo-pago';
import { Paginador } from '../../shared/paginador';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

/** Listado paginado de ventas con acceso al diálogo de detalle. */
@Component({
  selector: 'app-ventas-lista',
  imports: [AppIcon, MonedaPipe, FechaHoraPipe, Paginador],
  template: `
    <h2 class="mt-8 text-xl font-bold text-stone-800">Últimas ventas</h2>

    @if (errorCarga()) {
      <div class="mt-4 rounded-2xl border border-danger-600/30 bg-white p-6" role="alert">
        <p class="font-semibold text-danger-700">No se pudo cargar la lista de ventas.</p>
        <p class="mt-1 text-sm text-stone-500">{{ errorCarga() }}</p>
        <button
          type="button"
          (click)="reintentar.emit()"
          class="mt-4 h-11 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:opacity-90"
        >
          Reintentar
        </button>
      </div>
    } @else if (cargando()) {
      <div class="mt-4 flex animate-pulse flex-col gap-3" aria-label="Cargando ventas">
        <div class="h-24 rounded-2xl bg-white"></div>
        <div class="h-24 rounded-2xl bg-white"></div>
        <div class="h-24 rounded-2xl bg-white"></div>
      </div>
    } @else if (ventas().length === 0) {
      <div class="mt-4 rounded-2xl border border-stone-200 bg-white p-8 text-center">
        <p class="font-semibold text-stone-800">No hay ventas en este rango.</p>
        <p class="mt-1 text-sm text-stone-500">
          Probá con otro rango de fechas o limpiá los filtros.
        </p>
        @if (filtrosActivos()) {
          <button
            type="button"
            (click)="limpiarFiltros.emit()"
            class="mt-4 h-11 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Limpiar filtros
          </button>
        }
      </div>
    } @else {
      <ul class="mt-4 flex flex-col gap-3">
        @for (venta of ventas(); track venta.id) {
          <li>
            <button
              type="button"
              (click)="seleccionar.emit(venta)"
              [attr.aria-label]="'Ver detalle de la venta ' + venta.id"
              class="group block w-full cursor-pointer rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm transition-all hover:border-ink-300 hover:bg-ink-50/30 hover:shadow"
              [class.opacity-60]="venta.anulada"
            >
              <span class="flex flex-wrap items-center gap-3">
                <span class="font-mono text-lg font-bold text-stone-800">{{
                  venta.fecha | fechaHora
                }}</span>
                <span
                  class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold"
                  [class]="clasesMetodoPago(venta.metodo_pago)"
                >
                  <app-icon
                    [name]="
                      venta.metodo_pago === 'efectivo'
                        ? 'cash'
                        : venta.metodo_pago === 'transferencia'
                          ? 'bank'
                          : 'grid'
                    "
                    class="h-3.5 w-3.5"
                  />
                  {{ textoMetodoPago(venta.metodo_pago) }}
                </span>
                @if (venta.anulada) {
                  <span
                    class="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-600"
                    >Anulada</span
                  >
                }
                <span
                  class="ml-auto text-xl font-bold text-ink-800"
                  [class.line-through]="venta.anulada"
                >
                  {{ venta.total | moneda }}
                </span>
              </span>
              <span class="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span class="text-sm text-stone-500">
                  Venta #{{ venta.id }}
                  @if (venta.usuario) {
                    · {{ venta.usuario }}
                  }
                </span>
                <span
                  class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ink-200 bg-ink-50 px-3.5 text-sm font-semibold text-ink-800 transition-colors group-hover:border-ink-800 group-hover:bg-ink-800 group-hover:text-white"
                >
                  <app-icon name="eye" class="h-4 w-4" />
                  Ver detalle
                </span>
              </span>
            </button>
          </li>
        }
      </ul>

      <div class="mt-5">
        <app-paginador
          [pagina]="pagina()"
          [totalPaginas]="totalPaginas()"
          [resumenExtra]="total() + ' venta(s)'"
          [deshabilitado]="cargando()"
          ariaLabel="Paginación de ventas"
          (paginaCambiada)="paginaCambiada.emit($event)"
        />
      </div>
    }
  `,
})
export class VentasLista {
  readonly ventas = input.required<readonly VentaResumen[]>();
  readonly total = input.required<number>();
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();
  readonly cargando = input.required<boolean>();
  readonly errorCarga = input<string | null>(null);
  readonly filtrosActivos = input.required<boolean>();

  readonly seleccionar = output<VentaResumen>();
  readonly paginaCambiada = output<number>();
  readonly reintentar = output<void>();
  readonly limpiarFiltros = output<void>();

  protected readonly textoMetodoPago = textoMetodoPago;
  protected readonly clasesMetodoPago = clasesMetodoPago;
}
