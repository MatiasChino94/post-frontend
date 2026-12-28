import { hoyLocal, sumarDias } from './fecha-local';

describe('hoyLocal / sumarDias', () => {
  it('formatea la fecha local sin corrimiento por UTC', () => {
    expect(hoyLocal(new Date(2026, 11, 19, 23, 59))).toBe('2026-12-19');
    expect(hoyLocal(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05');
  });

  it('suma y resta días cruzando meses y años', () => {
    expect(sumarDias('2026-12-19', -6)).toBe('2026-12-13');
    expect(sumarDias('2026-12-19', -29)).toBe('2026-11-20');
    expect(sumarDias('2026-01-01', -1)).toBe('2025-12-31');
    expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02');
  });
});
