import { TestBed } from '@angular/core/testing';
import { ModalShell } from './modal-shell';

describe('ModalShell', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ModalShell] });
  });

  it('enfoca el panel al abrirse y emite closed con Escape o clic en el fondo', () => {
    const fixture = TestBed.createComponent(ModalShell);
    fixture.componentRef.setInput('ariaLabel', 'Diálogo de prueba');
    fixture.detectChanges();

    const panel = fixture.nativeElement.querySelector('section[role="dialog"]') as HTMLElement;
    expect(panel).not.toBeNull();
    expect(panel.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(panel);

    let cierres = 0;
    fixture.componentInstance.closed.subscribe(() => cierres++);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(cierres).toBe(1);

    const backdrop = fixture.nativeElement.querySelector('div') as HTMLElement;
    backdrop.click();
    expect(cierres).toBe(2);
  });

  it('no emite closed cuando closeDisabled es true', () => {
    const fixture = TestBed.createComponent(ModalShell);
    fixture.componentRef.setInput('closeDisabled', true);
    fixture.detectChanges();

    let cierres = 0;
    fixture.componentInstance.closed.subscribe(() => cierres++);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    const backdrop = fixture.nativeElement.querySelector('div') as HTMLElement;
    backdrop.click();

    expect(cierres).toBe(0);
  });
});
