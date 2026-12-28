import { formatearGramos, formatearKg, gramosDesdeKg, kgDesdeGramos } from './unidad-venta';

describe('conversión y formato de peso', () => {
  it('convierte entre kg y gramos con precisión decimal', () => {
    expect(gramosDesdeKg(0.25)).toBe(250);
    expect(gramosDesdeKg(1.25)).toBe(1250);
    expect(kgDesdeGramos(250)).toBe(0.25);
    expect(kgDesdeGramos(1500)).toBe(1.5);
    expect(gramosDesdeKg(kgDesdeGramos(333))).toBe(333);

    expect(gramosDesdeKg(0.142857)).toBe(142.857);
    expect(kgDesdeGramos(142.857)).toBe(0.142857);
    expect(gramosDesdeKg(0.0000008)).toBe(0.0008);
  });

  it('formatea gramos y kg en es-AR sin ceros de más', () => {
    expect(formatearGramos(0.25)).toBe('250 g');
    expect(formatearGramos(1.25)).toBe('1.250 g');
    expect(formatearGramos(0.142857)).toBe('142,857 g');
    expect(formatearKg(0.25)).toBe('0,250 kg');
    expect(formatearKg(1.25)).toBe('1,250 kg');
    expect(formatearKg(0.142857)).toBe('0,142857 kg');
  });
});
