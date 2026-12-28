import { Component, input, output } from '@angular/core';

export type PresetReporte = 'hoy' | 'ayer' | '7d' | '30d' | 'personalizado';
export type PresetRapido = Exclude<PresetReporte, 'personalizado'>;

const PRESETS: readonly { valor: PresetRapido; etiqueta: string }[] = [
  { valor: 'hoy', etiqueta: 'Hoy' },
  { valor: 'ayer', etiqueta: 'Ayer' },
  { valor: '7d', etiqueta: 'Últimos 7 días' },
  { valor: '30d', etiqueta: 'Últimos 30 días' },
];

/** Selector de período del reporte: botones rápidos y fechas personalizadas. */
@Component({
  selector: 'app-reportes-periodo',
  template: `
    <section
      class="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
      aria-label="Período del reporte"
    >
      <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Períodos rápidos">
        @for (opcion of presets; track opcion.valor) {
          <button
            type="button"
            (click)="presetElegido.emit(opcion.valor)"
            [attr.aria-pressed]="preset() === opcion.valor"
            class="flex h-11 items-center rounded-xl px-4 text-sm font-bold transition-colors"
            [class.bg-ink-800]="preset() === opcion.valor"
            [class.text-white]="preset() === opcion.valor"
            [class.border]="preset() !== opcion.valor"
            [class.border-stone-300]="preset() !== opcion.valor"
            [class.bg-white]="preset() !== opcion.valor"
            [class.text-stone-700]="preset() !== opcion.valor"
          >
            {{ opcion.etiqueta }}
          </button>
        }
      </div>

      <div class="mt-4 flex flex-wrap items-end gap-4">
        <div>
          <label for="reporte-desde" class="text-sm font-semibold text-stone-800">Desde</label>
          <input
            id="reporte-desde"
            type="date"
            [value]="desde()"
            (change)="alCambiarDesde($event)"
            class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
        </div>
        <div>
          <label for="reporte-hasta" class="text-sm font-semibold text-stone-800">Hasta</label>
          <input
            id="reporte-hasta"
            type="date"
            [value]="hasta()"
            (change)="alCambiarHasta($event)"
            class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
        </div>
        @if (preset() === 'personalizado') {
          <span
            class="flex h-11 items-center rounded-full bg-peach-100 px-3 text-xs font-bold text-peach-800"
          >
            Período personalizado
          </span>
        }
      </div>

      @if (errorFiltros()) {
        <p class="mt-3 text-xs font-medium text-danger-600" role="alert">{{ errorFiltros() }}</p>
      }
    </section>
  `,
})
export class ReportesPeriodo {
  readonly preset = input.required<PresetReporte>();
  readonly desde = input.required<string>();
  readonly hasta = input.required<string>();
  readonly errorFiltros = input<string | null>(null);

  readonly presetElegido = output<PresetRapido>();
  readonly desdeCambiado = output<string>();
  readonly hastaCambiado = output<string>();

  protected readonly presets = PRESETS;

  protected alCambiarDesde(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (valor) this.desdeCambiado.emit(valor);
  }

  protected alCambiarHasta(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (valor) this.hastaCambiado.emit(valor);
  }
}
