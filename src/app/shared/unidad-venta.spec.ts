import { formatearGramos, formatearKg, gramosDesdeKg, kgDesdeGramos } from './unidad-venta';

describe('conversión y formato de peso', () => {
  it('convierte entre kg y gramos con precisión de 1 g', () => {
    expect(gramosDesdeKg(0.25)).toBe(250);
    expect(gramosDesdeKg(1.25)).toBe(1250);
    expect(kgDesdeGramos(250)).toBe(0.25);
    expect(kgDesdeGramos(1500)).toBe(1.5);
    expect(gramosDesdeKg(kgDesdeGramos(333))).toBe(333);
  });

  it('formatea gramos y kg en es-AR', () => {
    expect(formatearGramos(0.25)).toBe('250 g');
    expect(formatearGramos(1.25)).toBe('1.250 g');
    expect(formatearKg(0.25)).toBe('0,250 kg');
    expect(formatearKg(1.25)).toBe('1,250 kg');
  });
});
