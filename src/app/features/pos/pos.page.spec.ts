import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PosPage } from './pos.page';

const yerba = {
  id: 1,
  nombre: 'Yerba Mate Suave 1 kg',
  precio: 2000,
  unidad_venta: 'unidad',
  codigo_barras: null,
  categoria: 'Almacén',
  imagen_url: '/uploads/productos/yerba.jpg',
  activo: true,
  created_at: '2026-12-19 09:00:00',
  updated_at: '2026-12-19 09:00:00',
};

const pan = {
  ...yerba,
  id: 2,
  nombre: 'Pan Lactal Blanco',
  precio: 2600,
  categoria: 'Panadería',
  imagen_url: null,
};

const jamon = {
  ...yerba,
  id: 3,
  nombre: 'Jamón Cocido a granel',
  precio: 12500,
  unidad_venta: 'kg',
  categoria: 'Fiambres',
  imagen_url: null,
};

const cajaAbierta = {
  id: 7,
  fecha_apertura: '2026-12-19 09:00:00',
  fecha_cierre: null,
  estado: 'abierta',
  monto_inicial: 1000,
  monto_cierre_real: null,
  usuario_apertura_id: 1,
  usuario_cierre_id: null,
  observaciones: null,
};

function completarInput(fixture: ComponentFixture<PosPage>, selector: string, valor: string): void {
  const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  expect(input).not.toBeNull();
  input.value = valor;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
}

function botonConTexto(fixture: ComponentFixture<PosPage>, texto: string): HTMLButtonElement {
  const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const boton = botones.find((b) => b.textContent?.includes(texto) ?? false);
  expect(boton).not.toBeUndefined();
  return boton as HTMLButtonElement;
}

describe('PosPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [PosPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideLocationMocks(),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
  });

  function reqCaja() {
    return httpMock.expectOne((r) => r.url.endsWith('/caja/actual') && r.method === 'GET');
  }

  function reqCategorias() {
    return httpMock.expectOne(
      (r) => r.url.endsWith('/productos') && r.params.get('limite') === '100',
    );
  }

  function reqGrilla() {
    return httpMock.expectOne(
      (r) => r.url.endsWith('/productos') && r.params.get('limite') === '50',
    );
  }

  function crearPagina(abierta: boolean): ComponentFixture<PosPage> {
    const fixture = TestBed.createComponent(PosPage);
    fixture.detectChanges();
    reqCaja().flush(abierta ? { caja: cajaAbierta, resumen: null } : { caja: null, resumen: null });
    reqCategorias().flush({ productos: [yerba, pan, jamon], total: 3, pagina: 1, limite: 100 });
    reqGrilla().flush({ productos: [yerba, pan, jamon], total: 3, pagina: 1, limite: 50 });
    fixture.detectChanges();
    return fixture;
  }

  it('sin caja abierta bloquea el POS y ofrece ir a abrir la caja', () => {
    const fixture = crearPagina(false);

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('No hay una caja abierta');
    expect(fixture.nativeElement.querySelector('a[href="/caja"]')).not.toBeNull();
    expect(texto).not.toContain('Yerba Mate Suave');
  });

  it('sumar agrega el producto al ticket y muestra el total previo', () => {
    const fixture = crearPagina(true);

    botonConTexto(fixture, 'Sumar').click();
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Yerba Mate Suave 1 kg');
    expect(texto).toContain('2.000,00');
  });

  it('los productos por kg muestran su chip, precio / kg y permiten cargar fracciones', () => {
    const fixture = crearPagina(true);
    const tarjetas: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('article'));
    const tarjetaJamon = tarjetas.find((a) => a.textContent?.includes('Jamón Cocido a granel'));
    expect(tarjetaJamon).toBeDefined();
    expect(tarjetaJamon?.textContent).toContain('Por kg');
    expect(tarjetaJamon?.textContent).toContain('/ kg');

    botonConTexto(fixture, 'Sumar').click();
    fixture.detectChanges();

    // El primer "Sumar" es la yerba (por unidad): no debe llevar el sufijo kg.
    const ticket = fixture.nativeElement.querySelector(
      'aside[aria-label="Ticket de venta"]',
    ) as HTMLElement;
    expect(ticket.textContent).toContain('cada uno');

    // Se agrega el jamón por kg y se ajusta a 0,25 kg.
    const botonJamon = Array.from(tarjetaJamon?.querySelectorAll('button') ?? []).find((b) =>
      b.textContent?.includes('Sumar'),
    ) as HTMLButtonElement;
    botonJamon.click();
    fixture.detectChanges();
    expect(ticket.textContent).toContain('por kg');

    const lineas = Array.from(ticket.querySelectorAll('li'));
    const lineaJamon = lineas.find((li) => li.textContent?.includes('Jamón Cocido a granel'));
    const inputCantidad = lineaJamon?.querySelector('input[type="number"]') as HTMLInputElement;
    inputCantidad.value = '0.25';
    inputCantidad.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    // 2.000 (yerba) + 12.500 × 0,25 = 5.125
    expect(ticket.textContent).toContain('5.125,00');
    expect(lineaJamon?.textContent).toContain('kg');
  });

  it('permite cantidades decimales editando la línea del ticket', () => {
    const fixture = crearPagina(true);
    botonConTexto(fixture, 'Sumar').click();
    fixture.detectChanges();

    const ticket = fixture.nativeElement.querySelector(
      'aside[aria-label="Ticket de venta"]',
    ) as HTMLElement;
    const inputCantidad = ticket.querySelector('input[type="number"]') as HTMLInputElement;
    inputCantidad.value = '0.5';
    inputCantidad.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(ticket.textContent).toContain('1.000,00');
  });

  it('Enter en el buscador agrega el primer resultado', () => {
    vi.useFakeTimers();
    const fixture = crearPagina(true);

    const buscador = fixture.nativeElement.querySelector('#pos-buscador') as HTMLInputElement;
    buscador.value = 'yerba';
    buscador.dispatchEvent(new Event('input', { bubbles: true }));
    buscador.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Yerba Mate Suave 1 kg');
    expect(fixture.nativeElement.textContent).toContain('COBRAR');
  });

  it('cobro en efectivo: vuelto previo, reintento con la misma clave y éxito que limpia', () => {
    const fixture = crearPagina(true);
    botonConTexto(fixture, 'Sumar').click();
    fixture.detectChanges();

    botonConTexto(fixture, 'COBRAR').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-payment-dialog')).not.toBeNull();

    // Pago justo por defecto: el input arranca en el total.
    const inputRecibido = fixture.nativeElement.querySelector('#pago-recibido') as HTMLInputElement;
    expect(Number(inputRecibido.value)).toBe(2000);

    completarInput(fixture, '#pago-recibido', '10000');
    expect(fixture.nativeElement.textContent).toContain('8.000,00');

    botonConTexto(fixture, 'Confirmar cobro').click();
    fixture.detectChanges();

    const primerIntento = httpMock.expectOne(
      (r) => r.url.endsWith('/ventas') && r.method === 'POST',
    );
    expect(primerIntento.request.body.items).toEqual([{ producto_id: 1, cantidad: 1 }]);
    expect(primerIntento.request.body.pagos).toEqual([
      { metodo: 'efectivo', monto: 2000, monto_recibido: 10000 },
    ]);
    const clave = primerIntento.request.body.idempotency_key as string;
    expect(typeof clave).toBe('string');
    expect(clave.length).toBeGreaterThan(0);

    // Error de red: el front sugiere reintentar con la misma clave.
    primerIntento.error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('misma clave');

    botonConTexto(fixture, 'Confirmar cobro').click();
    fixture.detectChanges();
    const reintento = httpMock.expectOne((r) => r.url.endsWith('/ventas') && r.method === 'POST');
    expect(reintento.request.body.idempotency_key).toBe(clave);
    reintento.flush({
      id: 55,
      fecha: '2026-12-19 10:15:00',
      metodo_pago: 'efectivo',
      total: 2000,
      anulada: false,
      caja_apertura_id: 7,
      usuario_id: 1,
      usuario: 'dontito',
      items: [
        {
          producto_id: 1,
          nombre_producto: 'Yerba Mate Suave 1 kg',
          cantidad: 1,
          unidad_venta: 'unidad',
          precio_unitario: 2000,
          subtotal: 2000,
        },
      ],
      pagos: [{ metodo: 'efectivo', monto: 2000, monto_recibido: 10000, vuelto: 8000 }],
      vuelto: 8000,
    });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Venta registrada');
    expect(texto).toContain('8.000,00');

    botonConTexto(fixture, 'Nueva venta').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-payment-dialog')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('El ticket está vacío');
  });

  it('cobro mixto: parte en efectivo + resto por transferencia exactos', () => {
    const fixture = crearPagina(true);
    botonConTexto(fixture, 'Sumar').click();
    fixture.detectChanges();

    botonConTexto(fixture, 'COBRAR').click();
    fixture.detectChanges();
    botonConTexto(fixture, 'Mixto').click();
    fixture.detectChanges();

    completarInput(fixture, '#pago-parte', '1200');
    completarInput(fixture, '#pago-recibido-mixto', '1200');
    expect(fixture.nativeElement.textContent).toContain('800,00');

    botonConTexto(fixture, 'Confirmar cobro').click();
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.url.endsWith('/ventas') && r.method === 'POST');
    expect(req.request.body.pagos).toEqual([
      { metodo: 'efectivo', monto: 1200, monto_recibido: 1200 },
      { metodo: 'transferencia', monto: 800 },
    ]);
    req.flush({
      id: 56,
      fecha: '2026-12-19 10:20:00',
      metodo_pago: 'mixto',
      total: 2000,
      anulada: false,
      caja_apertura_id: 7,
      usuario_id: 1,
      usuario: 'dontito',
      items: [
        {
          producto_id: 1,
          nombre_producto: 'Yerba Mate Suave 1 kg',
          cantidad: 1,
          unidad_venta: 'unidad',
          precio_unitario: 2000,
          subtotal: 2000,
        },
      ],
      pagos: [
        { metodo: 'efectivo', monto: 1200, monto_recibido: 1200, vuelto: 0 },
        { metodo: 'transferencia', monto: 800, monto_recibido: null, vuelto: null },
      ],
      vuelto: 0,
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sin vuelto');
  });

  it('la barra móvil de cobro abre el diálogo, con foco en el monto y Escape para salir', () => {
    const fixture = crearPagina(true);
    botonConTexto(fixture, 'Sumar').click();
    fixture.detectChanges();

    // En pantallas chicas el ticket queda abajo: la barra fija replica el COBRAR.
    const todos: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    const botonesCobrar = todos.filter((b) => b.textContent?.includes('COBRAR') ?? false);
    expect(botonesCobrar.length).toBeGreaterThanOrEqual(2);

    // El último COBRAR en el DOM es el de la barra fija inferior.
    botonesCobrar[botonesCobrar.length - 1]?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-payment-dialog')).not.toBeNull();

    // Al abrir, el foco va directo al monto recibido (pago justo preseleccionado).
    const activo = document.activeElement as HTMLElement | null;
    expect(activo?.id).toBe('pago-recibido');

    // Escape cierra el diálogo sin cobrar.
    const backdrop = fixture.nativeElement.querySelector('app-payment-dialog div') as HTMLElement;
    backdrop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-payment-dialog')).toBeNull();
  });
});
