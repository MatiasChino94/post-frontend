import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { hoyLocal } from '../../shared/fecha-local';
import { ReportesPage } from './reportes.page';

const resumenResp = {
  desde: '2026-12-19',
  hasta: '2026-12-19',
  cantidad_ventas: 14,
  total: 68400,
  ticket_promedio: 4885.71,
  por_metodo: { efectivo: 44200, tarjeta: 0, transferencia: 24200 },
  anuladas: { cantidad: 1, total: 6900 },
};

const porDiaResp = {
  desde: '2026-12-18',
  hasta: '2026-12-19',
  dias: [
    {
      dia: '2026-12-18',
      cantidad_ventas: 5,
      total: 20000,
      por_metodo: { efectivo: 12000, tarjeta: 0, transferencia: 8000 },
    },
    {
      dia: '2026-12-19',
      cantidad_ventas: 9,
      total: 48400,
      por_metodo: { efectivo: 32200, tarjeta: 0, transferencia: 16200 },
    },
  ],
};

const topResp = {
  desde: '2026-12-19',
  hasta: '2026-12-19',
  productos: [
    {
      producto_id: 1,
      nombre_producto: 'Yerba Mate Suave 1 kg',
      unidad_venta: 'kg',
      cantidad: 2.5,
      total: 3850,
    },
    {
      producto_id: 2,
      nombre_producto: 'Pan Lactal Blanco',
      unidad_venta: 'unidad',
      cantidad: 4,
      total: 10400,
    },
  ],
};

function botonConTexto(fixture: ComponentFixture<ReportesPage>, texto: string): HTMLButtonElement {
  const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const boton = botones.find((b) => b.textContent?.includes(texto) ?? false);
  expect(boton).not.toBeUndefined();
  return boton as HTMLButtonElement;
}

describe('ReportesPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ReportesPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function responderTodo(
    respuestas: {
      resumen?: typeof resumenResp;
      porDia?: typeof porDiaResp;
      top?: typeof topResp;
    } = {},
  ): void {
    for (let vuelta = 0; vuelta < 10; vuelta++) {
      const pendientes = httpMock.match((r) => r.method === 'GET');
      let respondio = false;
      for (const req of pendientes) {
        if (req.request.url.includes('/reportes/resumen')) {
          req.flush(respuestas.resumen ?? resumenResp);
          respondio = true;
        } else if (req.request.url.includes('/reportes/por-dia')) {
          req.flush(respuestas.porDia ?? porDiaResp);
          respondio = true;
        } else if (req.request.url.includes('/reportes/top-productos')) {
          req.flush(respuestas.top ?? topResp);
          respondio = true;
        }
      }
      if (!respondio) return;
    }
  }

  function crearPagina(): ComponentFixture<ReportesPage> {
    const fixture = TestBed.createComponent(ReportesPage);
    fixture.detectChanges();
    responderTodo();
    fixture.detectChanges();
    return fixture;
  }

  it('por defecto pide el día de hoy y muestra KPIs, por día y top productos', () => {
    const fixture = TestBed.createComponent(ReportesPage);
    fixture.detectChanges();

    const reqResumen = httpMock.expectOne((r) => r.url.includes('/reportes/resumen'));
    expect(reqResumen.request.params.get('desde')).toBe(hoyLocal());
    expect(reqResumen.request.params.get('hasta')).toBe(hoyLocal());
    reqResumen.flush(resumenResp);

    responderTodo();
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('68.400,00');
    expect(texto).toContain('4.885,71');
    expect(texto).toContain('44.200,00');
    // Las fechas solo-día llegan como "2026-12-18" y se muestran sin corrimiento.
    expect(texto).toContain('18/12/2026');
    expect(texto).toContain('Yerba Mate Suave 1 kg');
    expect(texto).toContain('2,5 kg');
    expect(texto).toContain('4 u.');
  });

  it('el top muestra por separado el mismo producto vendido por unidad y por kg', () => {
    const fixture = TestBed.createComponent(ReportesPage);
    fixture.detectChanges();
    responderTodo({
      top: {
        desde: '2026-12-19',
        hasta: '2026-12-19',
        productos: [
          {
            producto_id: 1,
            nombre_producto: 'Jamón Cocido',
            unidad_venta: 'kg',
            cantidad: 0.75,
            total: 9375,
          },
          {
            producto_id: 1,
            nombre_producto: 'Jamón Cocido',
            unidad_venta: 'unidad',
            cantidad: 3,
            total: 8850,
          },
        ],
      },
    });
    fixture.detectChanges();

    const items: HTMLElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('section[aria-label="Productos más vendidos"] li'),
    );
    expect(items.length).toBe(2);
    expect(items[0]?.textContent).toContain('0,75 kg');
    expect(items[1]?.textContent).toContain('3 u.');
  });

  it('el preset Últimos 7 días recalcula el rango hasta hoy', () => {
    const fixture = crearPagina();

    botonConTexto(fixture, 'Últimos 7 días').click();
    fixture.detectChanges();

    const hoy = new Date();
    const esperadoDesde = hoyLocal(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - 6));
    const reqResumen = httpMock.expectOne((r) => r.url.includes('/reportes/resumen'));
    expect(reqResumen.request.params.get('desde')).toBe(esperadoDesde);
    expect(reqResumen.request.params.get('hasta')).toBe(hoyLocal());
    reqResumen.flush(resumenResp);

    responderTodo();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Del');
  });

  it('un rango desde > hasta se valida en el front y no pide nada', () => {
    const fixture = crearPagina();

    const desde = fixture.nativeElement.querySelector('#reporte-desde') as HTMLInputElement;
    desde.value = '2999-01-01';
    desde.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'La fecha desde no puede ser mayor que la fecha hasta.',
    );
    httpMock.expectNone(() => true);
  });

  it('sin ventas en el período muestra los estados vacíos', () => {
    const fixture = TestBed.createComponent(ReportesPage);
    fixture.detectChanges();
    responderTodo({
      porDia: { desde: '2026-12-19', hasta: '2026-12-19', dias: [] },
      top: { desde: '2026-12-19', hasta: '2026-12-19', productos: [] },
    });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Sin ventas en este período.');
    expect(texto).toContain('Todavía no hay productos vendidos en este período.');
  });
});
