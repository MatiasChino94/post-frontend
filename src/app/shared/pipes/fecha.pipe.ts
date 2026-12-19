import { Pipe, PipeTransform } from '@angular/core';

/**
 * El back guarda fechas como texto local "YYYY-MM-DD HH:mm:ss".
 * Se interpretan como hora local (nunca vía toISOString()).
 */
function parsearLocal(valor: string): Date | null {
  const fecha = new Date(valor.includes('T') ? valor : valor.replace(' ', 'T'));
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const formatoHora = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** 19/12/2026 */
@Pipe({ name: 'fechaCorta' })
export class FechaCortaPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    if (!valor) return '—';
    const fecha = parsearLocal(valor);
    return fecha ? formatoFecha.format(fecha) : '—';
  }
}

/** 19/12/2026 · 21:24 */
@Pipe({ name: 'fechaHora' })
export class FechaHoraPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    if (!valor) return '—';
    const fecha = parsearLocal(valor);
    return fecha ? `${formatoFecha.format(fecha)} · ${formatoHora.format(fecha)}` : '—';
  }
}
