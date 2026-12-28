import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { hoyLocal } from '../../shared/fecha-local';
import { VentasPage } from './ventas.page';

const ventaEfectivo = {
  id: 11,
  fecha: '2026-12-19 10:42:00',
  metodo_pago: 'efectivo',
  total: 6900,
  anulada: false,
  caja_apertura_id: 7,
  usuario_id: 1,
  usuario: 'dontito',
};

const ventaTransferencia = {
  ...ventaEfectivo,
  id: 12,
  fecha: '2026-12-19 10:15:00',
  metodo_pago: 'transferencia',
  total: 9250,
};

const resumenResp = {
  desde: '2026-12-19',
  hasta: '2026-12-19',
  cantidad_ventas: 3,
  total: 68400,
  ticket_promedio: 22800,
  por_metodo: { efectivo: 44200, tarjeta: 0, transferencia: 24200 },
  anuladas: { cantidad: 0, total: 0 },
};

const listaResp = {
  ventas: [ventaEfectivo, ventaTransferencia],
  total: 3,
  pagina: 1,
  limite: 20,
  desde: '2026-12-19',
  hasta: '2026-12-19',
};

const detalleResp = {
  ...ventaEfectivo,
  items: [
    {
      producto_id: 1,
      nombre_producto: 'Jamón Cocido 200 g',
      cantidad: 1,
      unidad_venta: 'unidad',
      precio_unitario: 2950,
      subtotal: 2950,
    },
    {
      producto_id: 3,
      nombre_producto: 'Azúcar Común 1 kg',
      cantidad: 2,
      unidad_venta: 'kg',
      precio_unitario: 1975,
      subtotal: 3950,
    },
  ],
  pagos: [{ metodo: 'efectivo', monto: 6900, monto_recibido: 10000, vuelto: 3100 }],
  vuelto: 3100,
};

function botonConTexto(fixture: ComponentFixture<VentasPage>, texto: string): HTMLButtonElement {
  const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const boton = botones.find((b) => b.textContent?.includes(texto) ?? false);
  expect(boton).not.toBeUndefined();
  return boton as HTMLButtonElement;
}

describe('VentasPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [VentasPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function conteoPorMetodo(metodo: string | null): number {
    if (metodo === null) return 3;
    if (metodo === 'efectivo') return 2;
    if (metodo === 'transferencia') return 1;
    return 0;
  }

  /** Responde resumen + conteos + lista que estén pendientes. */
  function responderCargas(lista: typeof listaResp = listaResp): void {
    for (let vuelta = 0; vuelta < 10; vuelta++) {
      const pendientes = httpMock.match((r) => r.method === 'GET');
      let respondio = false;
      for (const req of pendientes) {
        if (req.request.url.includes('/reportes/resumen')) {
          req.flush(resumenResp);
          respondio = true;
        } else if (req.request.params.get('limite') === '1') {
          req.flush({
            ventas: [],
            total: conteoPorMetodo(req.request.params.get('metodo_pago')),
            pagina: 1,
            limite: 1,
            desde: '2026-12-19',
            hasta: '2026-12-19',
          });
          respondio = true;
        } else if (req.request.params.get('limite') === '20') {
          req.flush(lista);
          respondio = true;
        }
      }
      if (!respondio) return;
    }
  }

  function crearPagina(): ComponentFixture<VentasPage> {
    const fixture = TestBed.createComponent(VentasPage);
    fixture.detectChanges();
    responderCargas();
    fixture.detectChanges();
    return fixture;
  }

  it('carga el resumen y la lista del día por defecto (fechas locales)', () => {
    const fixture = TestBed.createComponent(VentasPage);
    fixture.detectChanges();

    const reqResumen = httpMock.expectOne((r) => r.url.includes('/reportes/resumen'));
    expect(reqResumen.request.params.get('desde')).toBe(hoyLocal());
    expect(reqResumen.request.params.get('hasta')).toBe(hoyLocal());
    reqResumen.flush(resumenResp);

    responderCargas();
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Total vendido hoy');
    expect(texto).toContain('68.400,00');
    expect(texto).toContain('44.200,00');
    expect(texto).toContain('24.200,00');
    expect(texto).toContain('Venta #11');
    expect(texto).toContain('(3)');
  });

  it('el chip de método vuelve a pedir la lista filtrada', () => {
    const fixture = crearPagina();

    botonConTexto(fixture, 'Solo Efectivo').click();
    fixture.detectChanges();

    const req = httpMock.expectOne(
      (r) =>
        r.url.endsWith('/ventas') &&
        r.params.get('metodo_pago') === 'efectivo' &&
        r.params.get('limite') === '20',
    );
    req.flush({ ...listaResp, ventas: [ventaEfectivo], total: 2 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Venta #11');
  });

  it('incluir anuladas manda incluir_anuladas=1 al servidor', () => {
    const fixture = crearPagina();

    const checkbox = fixture.nativeElement.querySelector('#incluir-anuladas') as HTMLInputElement;
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    const req = httpMock.expectOne(
      (r) => r.params.get('limite') === '20' && r.params.get('incluir_anuladas') === '1',
    );
    req.flush(listaResp);
    responderCargas();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Venta #11');
  });

  it('un rango desde > hasta se valida en el front y no pide nada', () => {
    const fixture = crearPagina();

    const desde = fixture.nativeElement.querySelector('#ventas-desde') as HTMLInputElement;
    desde.value = '2999-01-01';
    desde.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'La fecha desde no puede ser mayor que la fecha hasta.',
    );
    httpMock.expectNone(() => true);
  });

  it('el detalle muestra ítems y pagos con vuelto, y anular actualiza todo', () => {
    const fixture = crearPagina();

    const fila = fixture.nativeElement.querySelector(
      'button[aria-label="Ver detalle de la venta 11"]',
    ) as HTMLButtonElement;
    expect(fila).not.toBeNull();
    fila.click();
    fixture.detectChanges();

    const reqDetalle = httpMock.expectOne(
      (r) => r.url.endsWith('/ventas/11') && r.method === 'GET',
    );
    reqDetalle.flush(detalleResp);
    fixture.detectChanges();

    let texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Jamón Cocido 200 g');
    expect(texto).toContain('Azúcar Común 1 kg');
    expect(texto).toContain('1 u.');
    expect(texto).toContain('2 kg');
    expect(texto).toContain('/ kg');
    expect(texto).toContain('Recibido del cliente');
    expect(texto).toContain('10.000,00');
    expect(texto).toContain('Vuelto entregado');
    expect(texto).toContain('3.100,00');
    expect(texto).toContain('Entró en efectivo');
    expect(texto).toContain('6.900,00');

    botonConTexto(fixture, 'Anular venta').click();
    fixture.detectChanges();
    botonConTexto(fixture, 'Sí, anular venta').click();
    fixture.detectChanges();

    const reqAnular = httpMock.expectOne(
      (r) => r.url.endsWith('/ventas/11/anular') && r.method === 'POST',
    );
    reqAnular.flush({ ...detalleResp, anulada: true });

    responderCargas({
      ...listaResp,
      ventas: [{ ...ventaEfectivo, anulada: true }, ventaTransferencia],
    });
    fixture.detectChanges();

    texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Esta venta está anulada');
    expect(fixture.nativeElement.querySelector('app-venta-detalle-dialog')).not.toBeNull();
  });
});
