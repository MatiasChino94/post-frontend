import { AfterViewInit, Component, ElementRef, computed, input, output, viewChild } from '@angular/core';

export type ModalSize = 'md' | 'lg' | '2xl';

/**
 * Contenedor accesible reutilizable para todos los diálogos modales de la app:
 * - Cierra con `Escape` a nivel `document` y al hacer clic en el fondo oscuro.
 * - Respeta `closeDisabled` (ej. mientras se envía un formulario o hay un sub-diálogo abierto).
 * - Si ningún control interno tomó el foco al montarse, enfoca el panel del diálogo.
 */
@Component({
  selector: 'app-modal-shell',
  host: {
    '(document:keydown.escape)': 'solicitarCierre()',
  },
  template: `
    <div
      class="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink-950/50 p-4"
      role="presentation"
      (click)="solicitarCierre()"
    >
      <section
        #panel
        tabindex="-1"
        [attr.role]="role()"
        aria-modal="true"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [class]="clasesPanel()"
        (click)="$event.stopPropagation()"
      >
        <ng-content />
      </section>
    </div>
  `,
})
export class ModalShell implements AfterViewInit {
  readonly ariaLabel = input<string | null>(null);
  readonly ariaLabelledby = input<string | null>(null);
  readonly role = input<'dialog' | 'alertdialog'>('dialog');
  readonly size = input<ModalSize>('lg');
  readonly closeDisabled = input(false);

  readonly closed = output<void>();

  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  protected readonly clasesPanel = computed(() => {
    const base =
      'w-full rounded-2xl border border-ink-800/60 bg-white p-6 shadow-xl focus:outline-none';
    switch (this.size()) {
      case 'md':
        return `${base} max-w-md`;
      case 'lg':
        return `${base} max-w-lg`;
      case '2xl':
        return `${base} max-w-2xl sm:p-7`;
    }
  });

  ngAfterViewInit(): void {
    const el = this.panel()?.nativeElement;
    if (!el) return;
    const activo = typeof document !== 'undefined' ? document.activeElement : null;
    if (!activo || !el.contains(activo)) {
      el.focus();
    }
  }

  protected solicitarCierre(): void {
    if (!this.closeDisabled()) {
      this.closed.emit();
    }
  }
}
