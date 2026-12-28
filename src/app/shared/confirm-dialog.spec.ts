import { TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [ConfirmDialog] });
  });

  function crearDialogo() {
    const fixture = TestBed.createComponent(ConfirmDialog);
    fixture.componentRef.setInput('title', '¿Seguro?');
    fixture.componentRef.setInput('message', 'Esto no se puede deshacer.');
    fixture.detectChanges();
    return fixture;
  }

  it('confirmar y cancelar emiten sus salidas', () => {
    const fixture = crearDialogo();
    let confirmado = false;
    let cancelado = false;
    fixture.componentInstance.confirmed.subscribe(() => (confirmado = true));
    fixture.componentInstance.cancelled.subscribe(() => (cancelado = true));

    const botones: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    );
    const botonConfirmar = botones.find((b) => b.textContent?.includes('Confirmar'));
    botonConfirmar?.click();
    expect(confirmado).toBe(true);

    const botonCancelar = botones.find((b) => b.textContent?.includes('Cancelar'));
    botonCancelar?.click();
    expect(cancelado).toBe(true);
  });

  it('Escape cancela incluso si el foco quedó fuera del diálogo', () => {
    const fixture = crearDialogo();
    let cancelado = 0;
    fixture.componentInstance.cancelled.subscribe(() => cancelado++);

    const backdrop = fixture.nativeElement.querySelector('div') as HTMLElement;
    backdrop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(cancelado).toBe(1);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(cancelado).toBe(2);
  });
});
