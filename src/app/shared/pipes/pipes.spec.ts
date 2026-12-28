import { FechaCortaPipe, FechaHoraPipe } from './fecha.pipe';
import { MonedaPipe } from './moneda.pipe';

describe('MonedaPipe', () => {
  const pipe = new MonedaPipe();

  it('formatea miles y decimales en es-AR', () => {
    expect(pipe.transform(1234.56)).toContain('1.234,56');
    expect(pipe.transform(0)).toContain('0,00');
    expect(pipe.transform(1000000)).toContain('1.000.000,00');
  });

  it('muestra guión ante valores vacíos', () => {
    expect(pipe.transform(null)).toBe('—');
    expect(pipe.transform(undefined)).toBe('—');
  });
});

describe('pipes de fecha', () => {
  const corta = new FechaCortaPipe();
  const hora = new FechaHoraPipe();

  it('interpreta el texto local del back sin corrimiento de día', () => {
    expect(corta.transform('2026-12-19 00:30:00')).toBe('19/12/2026');
    expect(hora.transform('2026-12-19 21:24:00')).toContain('19/12/2026');
    expect(hora.transform('2026-12-19 21:24:00')).toContain('21:24');
  });

  it('una fecha sola (sin hora) no se corre de día por zona horaria', () => {
    expect(corta.transform('2026-12-19')).toBe('19/12/2026');
    expect(corta.transform('2026-01-01')).toBe('01/01/2026');
  });

  it('acepta ISO con T y devuelve guión ante vacío o inválido', () => {
    expect(corta.transform('2026-01-05T09:05:00')).toBe('05/01/2026');
    expect(corta.transform(null)).toBe('—');
    expect(corta.transform('')).toBe('—');
    expect(corta.transform('no-es-fecha')).toBe('—');
  });
});
