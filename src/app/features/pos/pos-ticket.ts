import { Component, computed, input, output } from '@angular/core';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { ItemCarrito } from './carrito';
import { PosTicketItem } from './pos-ticket-item';

/**
 * Columna derecha del POS (ticket de venta en curso) + barra fija inferior en pantallas chicas.
 */
@Component({
  selector: 'app-pos-ticket',
  imports: [AppIcon, MonedaPipe, PosTicketItem],
  host: { class: 'block lg:sticky lg:top-4 lg:col-span-2' },
  template: `
    <aside
      class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      aria-label="Ticket de venta"
    >
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="text-xl font-bold text-stone-800">Ticket de venta</h2>
          <p class="mt-0.5 text-sm text-stone-500">
            {{ cantidadArticulos() }} artículo(s) anotado(s)
          </p>
        </div>
        @if (hayItems()) {
          <button
            type="button"
            (click)="solicitarBorrarTodo.emit()"
            class="flex h-11 items-center gap-1.5 rounded-xl border border-danger-600/40 bg-white px-3.5
                   text-sm font-bold text-danger-700 transition-colors hover:bg-danger-50"
          >
            <app-icon name="trash" class="h-4 w-4" />
            Borrar todo
          </button>
        }
      </div>

      @if (!hayItems()) {
        <p class="mt-6 rounded-xl bg-stone-50 px-4 py-8 text-center text-sm text-stone-500">
          El ticket está vacío. Buscá un producto y sumalo con <strong>+ Sumar</strong> o con
          <strong>Enter</strong> en el buscador.
        </p>
      } @else {
        <ul class="mt-5 flex flex-col gap-4">
          @for (item of items(); track item.productoId) {
            <li class="border-b border-stone-100 pb-4 last:border-0 last:pb-0">
              <app-pos-ticket-item
                [item]="item"
                (cantidadCambiada)="
                  cambiarCantidad.emit({ productoId: item.productoId, cantidad: $event })
                "
                (quitado)="quitarItem.emit(item.productoId)"
              />
            </li>
          }
        </ul>

        <div class="mt-6 border-t border-stone-200 pt-4">
          <div class="flex items-end justify-between gap-3">
            <span class="text-sm font-bold tracking-wide text-stone-600 uppercase"
              >Total a cobrar</span
            >
            <span class="text-3xl font-bold text-stone-800">{{ total() | moneda }}</span>
          </div>
          <p class="mt-1 text-xs text-stone-500">
            Vista previa: el total oficial lo confirma el servidor al cobrar.
          </p>
          <button
            type="button"
            (click)="solicitarCobro.emit()"
            class="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                   text-lg font-bold text-white transition-opacity hover:opacity-90"
          >
            <app-icon name="cash" class="h-6 w-6" />
            COBRAR {{ total() | moneda }}
          </button>
        </div>
      }
    </aside>

    @if (hayItems()) {
      <div
        class="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 p-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <p class="text-xs font-bold tracking-wide text-stone-500 uppercase">Total a cobrar</p>
            <p class="truncate text-xl font-bold text-stone-800">
              {{ total() | moneda }}
            </p>
          </div>
          <button
            type="button"
            (click)="solicitarCobro.emit()"
            class="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand-600 px-5 text-base font-bold text-white transition-opacity hover:opacity-90"
          >
            <app-icon name="cash" class="h-5 w-5" />
            COBRAR
          </button>
        </div>
      </div>
    }
  `,
})
export class PosTicket {
  readonly items = input.required<readonly ItemCarrito[]>();
  readonly total = input.required<number>();
  readonly cantidadArticulos = input.required<number>();

  readonly cambiarCantidad = output<{ productoId: number; cantidad: number }>();
  readonly quitarItem = output<number>();
  readonly solicitarBorrarTodo = output<void>();
  readonly solicitarCobro = output<void>();

  protected readonly hayItems = computed(() => this.items().length > 0);
}
