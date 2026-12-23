import { UnidadVenta } from '../core/models';

/** Trata cualquier valor ausente o desconocido como venta por unidad. */
export function normalizarUnidad(unidad: UnidadVenta | null | undefined): UnidadVenta {
  return unidad === 'kg' ? 'kg' : 'unidad';
}

export function esPorPeso(unidad: UnidadVenta | null | undefined): boolean {
  return normalizarUnidad(unidad) === 'kg';
}

/** Sufijo corto para cantidades: `0,25 kg` / `2 u.` */
export function simboloUnidad(unidad: UnidadVenta | null | undefined): string {
  return esPorPeso(unidad) ? 'kg' : 'u.';
}

/** La venta por peso se guarda en kg con hasta 3 decimales (1 g de precisión). */
export function gramosDesdeKg(cantidadKg: number): number {
  return Math.round(cantidadKg * 1000);
}

export function kgDesdeGramos(gramos: number): number {
  return Math.round(gramos) / 1000;
}

const formatoGramos = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

const formatoKg = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

/** `0,25 kg` → `250 g` */
export function formatearGramos(cantidadKg: number): string {
  return `${formatoGramos.format(gramosDesdeKg(cantidadKg))} g`;
}

/** `0,25` → `0,250 kg` */
export function formatearKg(cantidadKg: number): string {
  return `${formatoKg.format(cantidadKg)} kg`;
}
