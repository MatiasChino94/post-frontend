import { MetodoVenta } from '../core/models';

/** Etiqueta legible de un método de pago/venta para la UI. */
export function textoMetodoPago(metodo: MetodoVenta): string {
  switch (metodo) {
    case 'efectivo':
      return 'Efectivo';
    case 'transferencia':
      return 'Transferencia';
    case 'mixto':
      return 'Mixto';
    case 'tarjeta':
      return 'Otro medio';
  }
}

/** Clases completas de Tailwind para el chip de método (se escanean en este archivo). */
export function clasesMetodoPago(metodo: MetodoVenta): string {
  switch (metodo) {
    case 'efectivo':
      return 'border-brand-600/40 bg-brand-50 text-brand-800';
    case 'transferencia':
      return 'border-ink-300 bg-ink-100 text-ink-800';
    case 'mixto':
      return 'border-peach-300 bg-peach-100 text-peach-800';
    case 'tarjeta':
      return 'border-stone-300 bg-stone-100 text-stone-600';
  }
}
