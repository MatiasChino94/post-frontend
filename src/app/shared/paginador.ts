import { Component, input, output } from '@angular/core';

/**
 * Barra de paginación reutilizable ("Anterior · Página X de Y · Siguiente").
 * `compacto` adapta alturas y espaciado para cabeceras de sección (ej. historial de caja).
 */
@Component({
  selector: 'app-paginador',
  template: `
    <nav
      [attr.aria-label]="ariaLabel()"
      class="flex items-center"
      [class.justify-between]="!compacto()"
      [class.gap-3]="!compacto()"
      [class.gap-2]="compacto()"
    >
      <button
        type="button"
        (click)="irA(pagina() - 1)"
        [disabled]="pagina() <= 1 || deshabilitado()"
        class="rounded-xl border border-stone-300 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        [class.h-11]="!compacto()"
        [class.px-4]="!compacto()"
        [class.h-10]="compacto()"
        [class.px-3]="compacto()"
      >
        Anterior
      </button>
      <span class="text-sm font-medium text-stone-600">
        Página {{ pagina() }} de {{ totalPaginas() }}{{ resumenExtra() ? ' · ' + resumenExtra() : '' }}
      </span>
      <button
        type="button"
        (click)="irA(pagina() + 1)"
        [disabled]="pagina() >= totalPaginas() || deshabilitado()"
        class="rounded-xl border border-stone-300 bg-white text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
        [class.h-11]="!compacto()"
        [class.px-4]="!compacto()"
        [class.h-10]="compacto()"
        [class.px-3]="compacto()"
      >
        Siguiente
      </button>
    </nav>
  `,
})
export class Paginador {
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();
  readonly resumenExtra = input<string | null>(null);
  readonly deshabilitado = input(false);
  readonly compacto = input(false);
  readonly ariaLabel = input('Paginación');

  readonly paginaCambiada = output<number>();

  protected irA(destino: number): void {
    if (this.deshabilitado()) return;
    if (destino < 1 || destino > this.totalPaginas()) return;
    this.paginaCambiada.emit(destino);
  }
}
