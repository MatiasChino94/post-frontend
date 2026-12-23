import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Producto } from '../../core/models';
import { CantidadPesoDialog } from './cantidad-peso-dialog';

const jamon: Producto = {
  id: 3,
  nombre: 'Jamón Cocido a granel',
  precio: 12500,
  unidad_venta: 'kg',
  codigo_barras: null,
  categoria: 'Fiambres',
  imagen_url: null,
  activo: true,
  created_at: '2026-12-19 09:00:00',
  updated_at: '2026-12-19 09:00:00',
};

function botonExacto(
  fixture: ComponentFixture<CantidadPesoDialog>,
  texto: string,
): HTMLButtonElement {
  const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const boton = botones.find((b) => b.textContent?.trim() === texto);
  expect(boton).toBeDefined();
  return boton as HTMLButtonElement;
}

function escribir(fixture: ComponentFixture<CantidadPesoDialog>, valor: string): void {
  const input = fixture.nativeElement.querySelector('#peso-cantidad') as HTMLInputElement;
  input.value = valor;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
}

describe('CantidadPesoDialog', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CantidadPesoDialog] });
  });

  function crearDialogo(producto: Producto = jamon) {
    const fixture = TestBed.createComponent(CantidadPesoDialog);
    fixture.componentRef.setInput('producto', producto);
    fixture.detectChanges();
    return fixture;
  }

  it('arranca en gramos con el foco en la cantidad y previsualiza 250 g', () => {
    const fixture = crearDialogo();
    const input = fixture.nativeElement.querySelector('#peso-cantidad') as HTMLInputElement;
    expect(document.activeElement).toBe(input);
    expect(botonExacto(fixture, 'Agregar al ticket').disabled).toBe(true);

    escribir(fixture, '250');
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('250 g');
    expect(texto).toContain('0,250 kg');
    expect(texto).toContain('3.125,00');

    let confirmada: number | null = null;
    fixture.componentInstance.confirmada.subscribe((kg) => (confirmada = kg));
    botonExacto(fixture, 'Agregar al ticket').click();
    expect(confirmada).toBe(0.25);
  });

  it('permite cambiar a kg, convierte lo tipeado y emite la cantidad en kg', () => {
    const fixture = crearDialogo();
    escribir(fixture, '250');
    botonExacto(fixture, 'kg').click();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#peso-cantidad') as HTMLInputElement;
    expect(input.value).toBe('0,25');
    expect(fixture.nativeElement.textContent).toContain('0,250 kg');

    escribir(fixture, '1,5');
    expect(fixture.nativeElement.textContent).toContain('1.500 g');
    expect(fixture.nativeElement.textContent).toContain('18.750,00');

    let confirmada: number | null = null;
    fixture.componentInstance.confirmada.subscribe((kg) => (confirmada = kg));
    botonExacto(fixture, 'Agregar al ticket').click();
    expect(confirmada).toBe(1.5);
  });

  it('valida gramos enteros, kg con hasta 3 decimales y valores inválidos', () => {
    const fixture = crearDialogo();
    const confirmar = () => botonExacto(fixture, 'Agregar al ticket');

    escribir(fixture, '250,5');
    expect(fixture.nativeElement.textContent).toContain('número entero');
    expect(confirmar().disabled).toBe(true);

    escribir(fixture, 'abc');
    expect(fixture.nativeElement.textContent).toContain('número válido');
    expect(confirmar().disabled).toBe(true);

    escribir(fixture, '0');
    expect(fixture.nativeElement.textContent).toContain('mayor a 0');
    expect(confirmar().disabled).toBe(true);

    botonExacto(fixture, 'kg').click();
    fixture.detectChanges();
    escribir(fixture, '0,0005');
    expect(fixture.nativeElement.textContent).toContain('hasta 3 decimales');
    expect(confirmar().disabled).toBe(true);
  });

  it('los atajos cargan la cantidad y permiten confirmar con Enter', () => {
    const fixture = crearDialogo();
    botonExacto(fixture, '500 g').click();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#peso-cantidad') as HTMLInputElement;
    expect(input.value).toBe('500');
    expect(fixture.nativeElement.textContent).toContain('0,500 kg');

    let confirmada: number | null = null;
    fixture.componentInstance.confirmada.subscribe((kg) => (confirmada = kg));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(confirmada).toBe(0.5);
  });

  it('por monto calcula los gramos justos ($ 1.000 → 80 g) y los emite en kg', () => {
    const fixture = crearDialogo();
    botonExacto(fixture, 'Por monto').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Monto que pidió el cliente');
    // En modo monto no hay atajos de gramos.
    expect(fixture.nativeElement.textContent).not.toContain('250 g');
    expect(botonExacto(fixture, 'Agregar al ticket').disabled).toBe(true);

    escribir(fixture, '1000');
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Hasta 80 g');
    expect(texto).toContain('0,080 kg');
    expect(texto).toContain('1.000,00');
    expect(texto).toContain('Tope del cliente');

    let confirmada: number | null = null;
    fixture.componentInstance.confirmada.subscribe((kg) => (confirmada = kg));
    botonExacto(fixture, 'Agregar al ticket').click();
    expect(confirmada).toBe(0.08);
  });

  it('por monto redondea hacia abajo al gramo para no superar el tope', () => {
    const fixture = crearDialogo({ ...jamon, precio: 7000 });
    botonExacto(fixture, 'Por monto').click();
    fixture.detectChanges();
    escribir(fixture, '1000');

    // 1000 / 7000 = 0,142857… kg → 142 g (143 g costaría 1001 > 1000).
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Hasta 142 g');
    expect(texto).toContain('0,142 kg');
    expect(texto).toContain('994,00');
    expect(texto).toContain('diferencia:');
    expect(texto).toContain('6,00');
    expect(texto).not.toContain('1.001,00');

    let confirmada: number | null = null;
    fixture.componentInstance.confirmada.subscribe((kg) => (confirmada = kg));
    botonExacto(fixture, 'Agregar al ticket').click();
    expect(confirmada).toBe(0.142);
  });

  it('por monto valida monto inválido, decimales de más y montos que no llegan a 1 g', () => {
    const fixture = crearDialogo();
    botonExacto(fixture, 'Por monto').click();
    fixture.detectChanges();
    const confirmar = () => botonExacto(fixture, 'Agregar al ticket');

    escribir(fixture, 'abc');
    expect(fixture.nativeElement.textContent).toContain('monto válido');
    expect(confirmar().disabled).toBe(true);

    escribir(fixture, '0');
    expect(fixture.nativeElement.textContent).toContain('mayor a 0');
    expect(confirmar().disabled).toBe(true);

    escribir(fixture, '10,999');
    expect(fixture.nativeElement.textContent).toContain('hasta 2 decimales');
    expect(confirmar().disabled).toBe(true);

    // 12.500/kg: $ 5 alcanza para 0,4 g → no llega a 1 g.
    escribir(fixture, '5');
    expect(fixture.nativeElement.textContent).toContain('no alcanza ni para 1 g');
    expect(confirmar().disabled).toBe(true);

    escribir(fixture, '1000,50');
    expect(fixture.nativeElement.textContent).toContain('Hasta 80 g');
    expect(confirmar().disabled).toBe(false);
  });

  it('cambiar de modo limpia la entrada y vuelve a enfocar el campo', () => {
    const fixture = crearDialogo();
    escribir(fixture, '250');
    botonExacto(fixture, 'Por monto').click();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('#peso-cantidad') as HTMLInputElement;
    expect(input.value).toBe('');
    expect(document.activeElement).toBe(input);

    botonExacto(fixture, 'Por peso').click();
    fixture.detectChanges();
    expect(botonExacto(fixture, '250 g')).toBeDefined();
    expect(input.value).toBe('');
  });

  it('Escape y Cancelar cierran sin agregar', () => {
    const fixture = crearDialogo();
    let cancelado = false;
    fixture.componentInstance.cancelada.subscribe(() => (cancelado = true));

    const backdrop = fixture.nativeElement.querySelector('div') as HTMLElement;
    backdrop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(cancelado).toBe(true);

    cancelado = false;
    botonExacto(fixture, 'Cancelar').click();
    expect(cancelado).toBe(true);
  });
});
