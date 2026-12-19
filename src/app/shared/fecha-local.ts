/**
 * Fecha local en formato `YYYY-MM-DD` (el que espera el back).
 * Nunca se usa `toISOString()`: eso convierte a UTC y puede correr el día.
 */
export function hoyLocal(fecha: Date = new Date()): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

/** Suma días a una fecha `YYYY-MM-DD` en hora local (para presets de rango). */
export function sumarDias(fechaIso: string, dias: number): string {
  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  return hoyLocal(new Date(anio!, mes! - 1, dia! + dias));
}
