import { Component, input, output } from '@angular/core';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import {
  esPorPeso,
  formatearGramos,
  formatearKg,
  gramosDesdeKg,
  kgDesdeGramos,
} from '../../shared/unidad-venta';
import { ItemCarrito, subtotalLinea } from './carrito';

/**
 * Renglón individual del ticket del POS: muestra el subtotal previo y permite
 * ajustar cantidades en unidades o en gramos (con pasos de ±1 u. o ±100 g).
 */
@Component({
  selector: 'app-pos-ticket-item',
  imports: [AppIcon, MonedaPipe],
  template: `
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="truncate font-bold text-stone-800">{{ item().nombre }}</p>
        <p class="text-sm text-stone-500">
          {{ item().precioUnitario | moneda }}
          @if (esPorPeso(item().unidadVenta)) {
            por kg
          } @else {
            cada uno
          }
        </p>
        @if (esPorPeso(item().unidadVenta)) {
          <p class="mt-1 text-sm font-semibold text-stone-700">
            {{ formatearGramos(item().cantidad) }}
            <span class="font-normal text-stone-500">
              ({{ formatearKg(item().cantidad) }} × {{ item().precioUnitario | moneda }} / kg)
            </span>
          </p>
        }
      </div>
      <p class="shrink-0 text-lg font-bold text-stone-800">
        {{ subtotalLinea(item()) | moneda }}
      </p>
    </div>

    <div class="mt-2.5 flex items-center justify-between gap-2">
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          (click)="restar()"
          [disabled]="!puedeRestar()"
          [attr.aria-label]="
            'Quitar ' +
            (esPorPeso(item().unidadVenta) ? '100 g' : '1 unidad') +
            ' de ' +
            item().nombre
          "
          class="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700
                 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <app-icon name="minus" class="h-4 w-4" />
        </button>
        <input
          type="number"
          inputmode="decimal"
          [step]="esPorPeso(item().unidadVenta) ? 0.000001 : 0.001"
          [min]="esPorPeso(item().unidadVenta) ? 0.000001 : 0.001"
          [value]="
            esPorPeso(item().unidadVenta) ? gramosDesdeKg(item().cantidad) : item().cantidad
          "
          (change)="alCambiarInput($event)"
          [attr.aria-label]="
            'Cantidad de ' +
            item().nombre +
            ' en ' +
            (esPorPeso(item().unidadVenta) ? 'gramos' : 'unidades')
          "
          class="h-11 w-24 rounded-xl border border-stone-300 bg-white px-2 text-center text-base font-semibold"
        />
        <span class="w-6 text-sm font-semibold text-stone-500" aria-hidden="true">
          {{ esPorPeso(item().unidadVenta) ? 'g' : 'u.' }}
        </span>
        <button
          type="button"
          (click)="sumar()"
          [attr.aria-label]="
            'Agregar ' +
            (esPorPeso(item().unidadVenta) ? '100 g' : '1 unidad') +
            ' de ' +
            item().nombre
          "
          class="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
        >
          <app-icon name="plus" class="h-4 w-4" />
        </button>
      </div>
      <button
        type="button"
        (click)="quitado.emit()"
        class="flex h-11 items-center gap-1.5 rounded-xl border border-danger-600/40 bg-white px-3
               text-sm font-bold text-danger-700 transition-colors hover:bg-danger-50"
      >
        <app-icon name="trash" class="h-4 w-4" />
        Quitar
      </button>
    </div>
  `,
})
export class PosTicketItem {
  readonly item = input.required<ItemCarrito>();

  readonly cantidadCambiada = output<number>();
  readonly quitado = output<void>();

  protected readonly esPorPeso = esPorPeso;
  protected readonly formatearGramos = formatearGramos;
  protected readonly formatearKg = formatearKg;
  protected readonly gramosDesdeKg = gramosDesdeKg;
  protected readonly subtotalLinea = subtotalLinea;

  protected puedeRestar(): boolean {
    const actual = this.item();
    return !esPorPeso(actual.unidadVenta) || gramosDesdeKg(actual.cantidad) > 100;
  }

  protected restar(): void {
    if (!this.puedeRestar()) return;
    const actual = this.item();
    this.cantidadCambiada.emit(
      esPorPeso(actual.unidadVenta) ? actual.cantidad - 0.1 : actual.cantidad - 1,
    );
  }

  protected sumar(): void {
    const actual = this.item();
    this.cantidadCambiada.emit(
      esPorPeso(actual.unidadVenta) ? actual.cantidad + 0.1 : actual.cantidad + 1,
    );
  }

  protected alCambiarInput(evento: Event): void {
    const actual = this.item();
    const input = evento.target as HTMLInputElement;
    const valor = Number.parseFloat(input.value);
    const porPeso = esPorPeso(actual.unidadVenta);
    const gramosValidos =
      porPeso &&
      Number.isFinite(valor) &&
      Math.abs(valor * 1_000_000 - Math.round(valor * 1_000_000)) <= 1e-6;
    const valido = Number.isFinite(valor) && valor > 0 && (!porPeso || gramosValidos);
    if (valido) {
      this.cantidadCambiada.emit(porPeso ? kgDesdeGramos(valor) : valor);
    } else {
      input.value = String(porPeso ? gramosDesdeKg(actual.cantidad) : actual.cantidad);
    }
  }
}
