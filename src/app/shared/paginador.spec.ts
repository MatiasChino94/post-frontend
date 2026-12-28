import { TestBed } from '@angular/core/testing';
import { Paginador } from './paginador';

describe('Paginador', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Paginador] });
  });

  it('deshabilita Anterior en página 1, emite al avanzar y muestra resumenExtra', () => {
    const fixture = TestBed.createComponent(Paginador);
    fixture.componentRef.setInput('pagina', 1);
    fixture.componentRef.setInput('totalPaginas', 3);
    fixture.componentRef.setInput('resumenExtra', '45 venta(s)');
    fixture.detectChanges();

    const [anterior, siguiente] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    ) as HTMLButtonElement[];

    expect(anterior?.disabled).toBe(true);
    expect(siguiente?.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Página 1 de 3 · 45 venta(s)');

    const emitidas: number[] = [];
    fixture.componentInstance.paginaCambiada.subscribe((p) => emitidas.push(p));
    siguiente?.click();
    expect(emitidas).toEqual([2]);

    fixture.componentRef.setInput('pagina', 3);
    fixture.detectChanges();
    expect(siguiente?.disabled).toBe(true);
  });
});
