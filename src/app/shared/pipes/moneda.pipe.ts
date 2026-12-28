import { Pipe, PipeTransform } from '@angular/core';

const formato = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Mismo redondeo a centavos que `utils/dinero.js` del back. */
export function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

/** Formatea un monto numérico como `$ 1.234,56` (es-AR). */
export function formatearMoneda(valor: number): string {
  return formato.format(valor);
}

/** $ 1.234,56 (es-AR). Entradas vacías se muestran como "—". */
@Pipe({ name: 'moneda' })
export class MonedaPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    if (valor === null || valor === undefined || Number.isNaN(valor)) return '—';
    return formatearMoneda(valor);
  }
}
