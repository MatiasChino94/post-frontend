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
