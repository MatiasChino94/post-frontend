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

/** La venta por peso se guarda en kg con hasta 9 decimales (0,000001 g). */
export function redondearKg(valor: number): number {
  return Math.round(valor * 1_000_000_000) / 1_000_000_000;
}

/** Redondeo a milésimas (3 decimales). */
export function redondear3(valor: number): number {
  return Math.round(valor * 1000) / 1000;
}

/** Devuelve gramos exactos (hasta 6 decimales) a partir de kg. */
export function gramosDesdeKg(cantidadKg: number): number {
  return Math.round(cantidadKg * 1_000_000_000) / 1_000_000;
}

export function kgDesdeGramos(gramos: number): number {
  return redondearKg(gramos / 1000);
}

const formatoCantidad = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 9,
});

/** Formatea una cantidad numérica en es-AR con hasta 9 decimales sin ceros sobrantes. */
export function formatearCantidad(cantidad: number): string {
  return formatoCantidad.format(cantidad);
}

const formatoGramos = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 6 });

const formatoKg = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 9,
});

/** `0,25 kg` → `250 g`; `0,142857 kg` → `142,857 g` */
export function formatearGramos(cantidadKg: number): string {
  return `${formatoGramos.format(gramosDesdeKg(cantidadKg))} g`;
}

/** `0,25` → `0,250 kg`; `0,142857` → `0,142857 kg` */
export function formatearKg(cantidadKg: number): string {
  return `${formatoKg.format(cantidadKg)} kg`;
}
