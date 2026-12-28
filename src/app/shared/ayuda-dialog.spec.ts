import { provideLocationMocks } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AyudaDialog } from './ayuda-dialog';

describe('AyudaDialog', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AyudaDialog],
      providers: [provideRouter([]), provideLocationMocks()],
    });
  });

  it('muestra el flujo de venta, los atajos y los accesos rápidos', () => {
    const fixture = TestBed.createComponent(AyudaDialog);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Para vender');
    expect(texto).toContain('Enter');
    expect(texto).toContain('Esc');

    const enlaces: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('a'));
    const hrefs = enlaces.map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/caja', '/productos', '/ventas', '/reportes']);
  });

  it('cerrar y Escape emiten cerrado', () => {
    const fixture = TestBed.createComponent(AyudaDialog);
    fixture.detectChanges();

    let emisiones = 0;
    fixture.componentInstance.cerrado.subscribe(() => emisiones++);

    const botonCerrar = fixture.nativeElement.querySelector(
      'button[aria-label="Cerrar ayuda"]',
    ) as HTMLButtonElement;
    botonCerrar.click();
    expect(emisiones).toBe(1);

    const backdrop = fixture.nativeElement.querySelector('div') as HTMLElement;
    backdrop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(emisiones).toBe(2);
  });
});
