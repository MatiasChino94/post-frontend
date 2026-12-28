import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MetodoVenta } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';

/** Barra de filtros de ventas: chips por método con conteos, rango de fechas y toggle de anuladas. */
@Component({
  selector: 'app-ventas-filtros',
  imports: [RouterLink, AppIcon],
  template: `
    <section
      class="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
      aria-label="Filtros de ventas"
    >
      <div class="flex flex-wrap items-end gap-4">
        <div
          class="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Filtrar por método de pago"
        >
          <button
            type="button"
            (click)="metodoElegido.emit(null)"
            [attr.aria-pressed]="metodoActivo() === null"
            class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
            [class.bg-ink-800]="metodoActivo() === null"
            [class.text-white]="metodoActivo() === null"
            [class.border]="metodoActivo() !== null"
            [class.border-stone-300]="metodoActivo() !== null"
            [class.bg-white]="metodoActivo() !== null"
            [class.text-stone-700]="metodoActivo() !== null"
          >
            <app-icon name="grid" class="h-4 w-4" />
            Todas
            @if (conteoTodas() !== null) {
              ({{ conteoTodas() }})
            }
          </button>
          <button
            type="button"
            (click)="metodoElegido.emit('efectivo')"
            [attr.aria-pressed]="metodoActivo() === 'efectivo'"
            class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
            [class.bg-ink-800]="metodoActivo() === 'efectivo'"
            [class.text-white]="metodoActivo() === 'efectivo'"
            [class.border]="metodoActivo() !== 'efectivo'"
            [class.border-stone-300]="metodoActivo() !== 'efectivo'"
            [class.bg-white]="metodoActivo() !== 'efectivo'"
            [class.text-stone-700]="metodoActivo() !== 'efectivo'"
          >
            <app-icon name="cash" class="h-4 w-4" />
            Solo Efectivo
            @if (conteoEfectivo() !== null) {
              ({{ conteoEfectivo() }})
            }
          </button>
          <button
            type="button"
            (click)="metodoElegido.emit('transferencia')"
            [attr.aria-pressed]="metodoActivo() === 'transferencia'"
            class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
            [class.bg-ink-800]="metodoActivo() === 'transferencia'"
            [class.text-white]="metodoActivo() === 'transferencia'"
            [class.border]="metodoActivo() !== 'transferencia'"
            [class.border-stone-300]="metodoActivo() !== 'transferencia'"
            [class.bg-white]="metodoActivo() !== 'transferencia'"
            [class.text-stone-700]="metodoActivo() !== 'transferencia'"
          >
            <app-icon name="bank" class="h-4 w-4" />
            Solo Transferencia
            @if (conteoTransferencia() !== null) {
              ({{ conteoTransferencia() }})
            }
          </button>
          <button
            type="button"
            (click)="metodoElegido.emit('mixto')"
            [attr.aria-pressed]="metodoActivo() === 'mixto'"
            class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
            [class.bg-ink-800]="metodoActivo() === 'mixto'"
            [class.text-white]="metodoActivo() === 'mixto'"
            [class.border]="metodoActivo() !== 'mixto'"
            [class.border-stone-300]="metodoActivo() !== 'mixto'"
            [class.bg-white]="metodoActivo() !== 'mixto'"
            [class.text-stone-700]="metodoActivo() !== 'mixto'"
          >
            <app-icon name="plus" class="h-4 w-4" />
            Mixto
            @if (conteoMixto() !== null) {
              ({{ conteoMixto() }})
            }
          </button>
        </div>

        <a
          routerLink="/caja"
          class="ml-auto flex h-11 items-center gap-2 rounded-xl bg-peach-200 px-4 text-sm font-bold
                 text-peach-800 transition-colors hover:bg-peach-300"
        >
          <app-icon name="lock" class="h-4 w-4" />
          Cerrar caja del día
        </a>
      </div>

      <div class="mt-4 flex flex-wrap items-end gap-4">
        <div>
          <label for="ventas-desde" class="text-sm font-semibold text-stone-800">Desde</label>
          <input
            id="ventas-desde"
            type="date"
            [value]="desde()"
            (change)="alCambiarDesde($event)"
            class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
        </div>
        <div>
          <label for="ventas-hasta" class="text-sm font-semibold text-stone-800">Hasta</label>
          <input
            id="ventas-hasta"
            type="date"
            [value]="hasta()"
            (change)="alCambiarHasta($event)"
            class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
        </div>
        <label
          class="flex h-11 cursor-pointer items-center gap-2 text-sm font-medium text-stone-700"
        >
          <input
            id="incluir-anuladas"
            type="checkbox"
            [checked]="incluirAnuladas()"
            (change)="alCambiarAnuladas($event)"
            class="h-5 w-5 rounded border-stone-300 accent-brand-600"
          />
          Incluir anuladas
        </label>
        @if (filtrosActivos()) {
          <button
            type="button"
            (click)="limpiar.emit()"
            class="h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Limpiar filtros
          </button>
        }
      </div>

      @if (errorFiltros()) {
        <p class="mt-3 text-xs font-medium text-danger-600" role="alert">{{ errorFiltros() }}</p>
      }
    </section>
  `,
})
export class VentasFiltros {
  readonly metodoActivo = input<MetodoVenta | null>(null);
  readonly desde = input.required<string>();
  readonly hasta = input.required<string>();
  readonly incluirAnuladas = input.required<boolean>();
  readonly filtrosActivos = input.required<boolean>();
  readonly errorFiltros = input<string | null>(null);

  readonly conteoTodas = input<number | null>(null);
  readonly conteoEfectivo = input<number | null>(null);
  readonly conteoTransferencia = input<number | null>(null);
  readonly conteoMixto = input<number | null>(null);

  readonly metodoElegido = output<MetodoVenta | null>();
  readonly desdeCambiado = output<string>();
  readonly hastaCambiado = output<string>();
  readonly incluirAnuladasCambiado = output<boolean>();
  readonly limpiar = output<void>();

  protected alCambiarDesde(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (valor) this.desdeCambiado.emit(valor);
  }

  protected alCambiarHasta(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (valor) this.hastaCambiado.emit(valor);
  }

  protected alCambiarAnuladas(evento: Event): void {
    this.incluirAnuladasCambiado.emit((evento.target as HTMLInputElement).checked);
  }
}
