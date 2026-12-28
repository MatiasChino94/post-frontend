export function clasesDiferencia(diferencia: number | null): string {
  if (diferencia === null) return 'bg-stone-100 text-stone-600';
  if (diferencia > 0) return 'bg-brand-50 text-brand-800';
  if (diferencia < 0) return 'bg-danger-50 text-danger-700';
  return 'bg-peach-100 text-peach-800';
}

export function textoDiferencia(diferencia: number | null): string {
  if (diferencia === null) return '—';
  if (diferencia > 0) return 'Sobrante';
  if (diferencia < 0) return 'Faltante';
  return 'Justa';
}
