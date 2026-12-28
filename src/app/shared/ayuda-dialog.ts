import { Component, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppIcon } from './icons/app-icon';

interface AccesoRapido {
  readonly ruta: string;
  readonly etiqueta: string;
  readonly icono: 'calculator' | 'tag' | 'receipt' | 'chart';
  readonly descripcion: string;
}

const ACCESOS: readonly AccesoRapido[] = [
  {
    ruta: '/caja',
    etiqueta: 'Caja',
    icono: 'calculator',
    descripcion: 'Abrir, movimientos y arqueo',
  },
  {
    ruta: '/productos',
    etiqueta: 'Productos y Precios',
    icono: 'tag',
    descripcion: 'Alta, precios y fotos',
  },
  {
    ruta: '/ventas',
    etiqueta: 'Ventas de hoy',
    icono: 'receipt',
    descripcion: 'Detalle y anulación',
  },
  { ruta: '/reportes', etiqueta: 'Reportes', icono: 'chart', descripcion: 'Totales por período' },
];

/** Ayuda rápida del header del POS: flujo de venta, atajos y accesos directos. */
@Component({
  selector: 'app-ayuda-dialog',
  imports: [RouterLink, AppIcon],
  host: {
    '(document:keydown.escape)': 'cerrado.emit()',
  },
  template: `
    <div
      class="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink-950/50 p-4"
      role="presentation"
      (click)="cerrado.emit()"
    >
      <section
        class="w-full max-w-lg rounded-2xl border border-ink-800/60 bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Ayuda rápida"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="rounded-xl bg-ink-800 p-2.5 text-white">
              <app-icon name="help-circle" class="h-6 w-6" />
            </span>
            <div>
              <h2 class="text-xl font-bold text-stone-800">Ayuda rápida</h2>
              <p class="text-sm text-stone-500">Para cobrar sin vueltas.</p>
            </div>
          </div>
          <button
            type="button"
            (click)="cerrado.emit()"
            aria-label="Cerrar ayuda"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50"
          >
            <app-icon name="x" class="h-5 w-5" />
          </button>
        </div>

        <h3 class="mt-6 text-sm font-bold tracking-wide text-stone-500 uppercase">Para vender</h3>
        <ol class="mt-2 flex flex-col gap-2 text-sm text-stone-700">
          <li class="flex gap-2.5">
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
              >1</span
            >
            <span
              >Abrí la <strong>caja</strong> del turno (sin caja abierta el POS no deja
              vender).</span
            >
          </li>
          <li class="flex gap-2.5">
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
              >2</span
            >
            <span
              >Buscá el producto y tocá <strong>+ Sumar</strong>, o presioná
              <strong>Enter</strong> para sumar el primero.</span
            >
          </li>
          <li class="flex gap-2.5">
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
              >3</span
            >
            <span
              >Ajustá las cantidades en el ticket: aceptan decimales para vender por peso (ej.
              0,500).</span
            >
          </li>
          <li class="flex gap-2.5">
            <span
              class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white"
              >4</span
            >
            <span
              >Tocá <strong>COBRAR</strong> y elegí cómo paga: efectivo (con vuelto), transferencia
              o mixto.</span
            >
          </li>
        </ol>

        <h3 class="mt-6 text-sm font-bold tracking-wide text-stone-500 uppercase">
          Atajos de teclado
        </h3>
        <ul class="mt-2 flex flex-col gap-1.5 text-sm text-stone-700">
          <li>
            <kbd class="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs font-bold">Enter</kbd>
            en el buscador: agrega el primer producto y limpia la búsqueda.
          </li>
          <li>
            <kbd class="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs font-bold">Esc</kbd>:
            cierra el diálogo abierto (cobro, detalle, confirmaciones).
          </li>
          <li>
            <kbd class="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-xs font-bold">Tab</kbd>:
            recorre buscador, productos, ticket y botón de cobro.
          </li>
        </ul>

        <h3 class="mt-6 text-sm font-bold tracking-wide text-stone-500 uppercase">
          Accesos rápidos
        </h3>
        <div class="mt-2 grid gap-2 sm:grid-cols-2">
          @for (acceso of accesos; track acceso.ruta) {
            <a
              [routerLink]="acceso.ruta"
              (click)="cerrado.emit()"
              class="flex items-center gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 transition-colors hover:border-brand-600/50 hover:bg-brand-50"
            >
              <app-icon [name]="acceso.icono" class="h-5 w-5 shrink-0 text-ink-800" />
              <span class="min-w-0">
                <span class="block truncate text-sm font-bold text-stone-800">{{
                  acceso.etiqueta
                }}</span>
                <span class="block truncate text-xs text-stone-500">{{ acceso.descripcion }}</span>
              </span>
            </a>
          }
        </div>
      </section>
    </div>
  `,
})
export class AyudaDialog {
  readonly cerrado = output<void>();
  protected readonly accesos = ACCESOS;
}
