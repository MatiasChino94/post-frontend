import { Component, input, output } from '@angular/core';
import { AppIcon } from './icons/app-icon';

/**
 * Confirmación genérica (ej. dar de baja un producto, cerrar la caja).
 * El padre lo muestra con `@if` y escucha `confirmed` / `cancelled`.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [AppIcon],
  host: {
    '(document:keydown.escape)': 'cancelled.emit()',
  },
  template: `
    <div
      class="fixed inset-0 z-40 grid place-items-center bg-ink-950/50 p-4"
      role="presentation"
      (click)="onBackdrop()"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        [attr.aria-label]="title()"
        class="w-full max-w-md rounded-2xl border border-ink-800/60 bg-white p-6 shadow-xl"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-4">
          <h2 class="text-lg font-bold text-stone-800">{{ title() }}</h2>
          <button
            type="button"
            (click)="cancelled.emit()"
            aria-label="Cerrar"
            class="rounded-lg border border-stone-300 p-1.5 text-stone-500 transition-colors hover:bg-stone-100"
          >
            <app-icon name="x" class="h-4 w-4" />
          </button>
        </div>

        <p class="mt-2 text-sm text-stone-600">{{ message() }}</p>

        <div class="mt-6 flex justify-end gap-2">
          <button
            type="button"
            (click)="cancelled.emit()"
            class="h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold
                   text-stone-700 transition-colors hover:bg-stone-100"
          >
            {{ cancelLabel() }}
          </button>
          <button
            type="button"
            (click)="confirmed.emit()"
            class="h-11 rounded-xl px-4 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            [class.bg-danger-600]="dangerous()"
            [class.bg-brand-600]="!dangerous()"
          >
            {{ confirmLabel() }}
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ConfirmDialog {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly cancelLabel = input('Cancelar');
  /** Rojo (acciones destructivas) en vez de verde. */
  readonly dangerous = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected onBackdrop(): void {
    this.cancelled.emit();
  }
}
