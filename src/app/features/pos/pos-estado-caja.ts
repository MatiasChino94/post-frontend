import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppIcon } from '../../shared/icons/app-icon';

/**
 * Estados previos del POS cuando todavía no se puede vender:
 * verificando caja, error de red o turno cerrado con acceso directo a `/caja`.
 */
@Component({
  selector: 'app-pos-estado-caja',
  imports: [RouterLink, AppIcon],
  template: `
    @if (cargando()) {
      <div class="animate-pulse" aria-label="Cargando caja">
        <div class="h-10 w-64 rounded-xl bg-stone-200"></div>
        <div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div class="h-56 rounded-2xl bg-white"></div>
          <div class="h-56 rounded-2xl bg-white"></div>
          <div class="h-56 rounded-2xl bg-white"></div>
        </div>
      </div>
    } @else if (error()) {
      <div
        class="mx-auto max-w-lg rounded-2xl border border-danger-600/30 bg-white p-8 text-center"
        role="alert"
      >
        <p class="text-lg font-bold text-danger-700">No se pudo verificar el estado de la caja.</p>
        <p class="mt-2 text-sm text-stone-500">{{ error() }}</p>
        <button
          type="button"
          (click)="reintentar.emit()"
          class="mt-5 h-12 rounded-xl bg-brand-600 px-6 text-base font-bold text-white hover:opacity-90"
        >
          Reintentar
        </button>
      </div>
    } @else {
      <div
        class="mx-auto max-w-lg rounded-2xl border border-peach-300 bg-white p-8 text-center"
        role="alert"
      >
        <span
          class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-peach-100 text-peach-800"
        >
          <app-icon name="lock" class="h-9 w-9" />
        </span>
        <h1 class="mt-4 text-2xl font-bold text-stone-800">No hay una caja abierta</h1>
        <p class="mt-2 text-sm text-stone-600">
          Para vender primero hay que abrir la caja del turno con el efectivo inicial.
        </p>
        <div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <a
            routerLink="/caja"
            class="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-base font-bold text-white hover:opacity-90"
          >
            <app-icon name="calculator" class="h-5 w-5" />
            Ir a abrir la caja
          </a>
          <button
            type="button"
            (click)="reintentar.emit()"
            class="h-12 rounded-xl border border-stone-300 bg-white px-6 text-base font-semibold text-stone-700 hover:bg-stone-50"
          >
            Ya la abrí, actualizar
          </button>
        </div>
      </div>
    }
  `,
})
export class PosEstadoCaja {
  readonly cargando = input.required<boolean>();
  readonly error = input<string | null>(null);

  readonly reintentar = output<void>();
}
