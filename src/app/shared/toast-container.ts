import { Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { AppIcon } from './icons/app-icon';

@Component({
  selector: 'app-toast-container',
  imports: [AppIcon],
  template: `
    <div
      class="pointer-events-none fixed right-4 bottom-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
      aria-live="polite"
    >
      @for (toast of toasts.toasts(); track toast.id) {
        <div
          [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
          class="pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg"
          [class.bg-brand-700]="toast.kind === 'success'"
          [class.border-brand-800]="toast.kind === 'success'"
          [class.text-white]="toast.kind === 'success'"
          [class.bg-danger-600]="toast.kind === 'error'"
          [class.border-danger-700]="toast.kind === 'error'"
          [class.text-white]="toast.kind === 'error'"
          [class.border-ink-800]="toast.kind === 'info'"
          [class.bg-white]="toast.kind === 'info'"
          [class.text-stone-800]="toast.kind === 'info'"
        >
          <p class="flex-1 text-sm font-medium">{{ toast.mensaje }}</p>
          <button
            type="button"
            (click)="toasts.cerrar(toast.id)"
            [attr.aria-label]="'Cerrar aviso'"
            class="rounded-md p-0.5 opacity-80 transition-opacity hover:opacity-100"
          >
            <app-icon name="x" class="h-4 w-4" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainer {
  protected readonly toasts = inject(ToastService);
}
