import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastService } from '../../core/toast.service';
import { CajaPage } from './caja.page';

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

const resumenAbierto = {
  cantidad_ventas: 3,
  total: 2500,
  por_metodo: { efectivo: 2000, tarjeta: 0, transferencia: 500 },
  vuelto_entregado: 300,
  movimientos: { cantidad: 1, ingresos: 500, egresos: 0 },
  efectivo_esperado: 3500,
};

function completarInput(
  fixture: ComponentFixture<CajaPage>,
  selector: string,
  valor: string,
): void {
  const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  expect(input).not.toBeNull();
  input.value = valor;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
}

function botonConTexto(fixture: ComponentFixture<CajaPage>, texto: string): HTMLButtonElement {
  const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const boton = botones.find((b) => b.textContent?.includes(texto) ?? false);
  expect(boton).not.toBeUndefined();
  return boton as HTMLButtonElement;
}

function enviarFormularioDe(fixture: ComponentFixture<CajaPage>, selectorCampo: string): void {
  const campo = fixture.nativeElement.querySelector(selectorCampo) as HTMLElement;
  const form = campo.closest('form') as HTMLFormElement;
  expect(form).not.toBeNull();
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  fixture.detectChanges();
}

describe('CajaPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CajaPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function reqActual() {
    return httpMock.expectOne((r) => r.url.endsWith('/caja/actual') && r.method === 'GET');
  }

  function reqHistorial() {
    return httpMock.expectOne((r) => r.url.endsWith('/caja/historial') && r.method === 'GET');
  }

  function reqMovimientos() {
    return httpMock.expectOne((r) => r.url.endsWith('/caja/movimientos') && r.method === 'GET');
  }

  function crearPaginaCerrada(): ComponentFixture<CajaPage> {
    const fixture = TestBed.createComponent(CajaPage);
    fixture.detectChanges();
    reqActual().flush({ caja: null, resumen: null });
    reqHistorial().flush({ cajas: [], total: 0, pagina: 1, limite: 20 });
    fixture.detectChanges();
    return fixture;
  }

  function crearPaginaAbierta(): ComponentFixture<CajaPage> {
    const fixture = TestBed.createComponent(CajaPage);
    fixture.detectChanges();
    reqActual().flush({ caja: cajaAbierta, resumen: resumenAbierto });
    reqMovimientos().flush({ movimientos: [] });
    reqHistorial().flush({ cajas: [], total: 0, pagina: 1, limite: 20 });
    fixture.detectChanges();
    return fixture;
  }

  it('sin caja abierta muestra el formulario de apertura', () => {
    const fixture = crearPaginaCerrada();

    expect(fixture.nativeElement.textContent).toContain('No hay una caja abierta');
    expect(fixture.nativeElement.querySelector('#caja-monto-inicial')).not.toBeNull();
  });

  it('abrir caja envía el monto inicial y pasa al estado abierta', () => {
    const fixture = crearPaginaCerrada();
    completarInput(fixture, '#caja-monto-inicial', '5000');
    enviarFormularioDe(fixture, '#caja-monto-inicial');

    const req = httpMock.expectOne((r) => r.url.endsWith('/caja/abrir') && r.method === 'POST');
    expect(req.request.body).toEqual({ monto_inicial: 5000 });
    req.flush({ caja: cajaAbierta, resumen: resumenAbierto });

    reqActual().flush({ caja: cajaAbierta, resumen: resumenAbierto });
    reqMovimientos().flush({ movimientos: [] });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Caja abierta');
  });

  it('si abrir responde 409 muestra el error y refresca el estado', () => {
    const fixture = crearPaginaCerrada();
    completarInput(fixture, '#caja-monto-inicial', '1000');
    enviarFormularioDe(fixture, '#caja-monto-inicial');

    const req = httpMock.expectOne((r) => r.url.endsWith('/caja/abrir'));
    req.flush({ error: 'Ya hay una caja abierta' }, { status: 409, statusText: 'Conflict' });

    reqActual().flush({ caja: cajaAbierta, resumen: resumenAbierto });
    reqMovimientos().flush({ movimientos: [] });
    fixture.detectChanges();

    const toasts = TestBed.inject(ToastService).toasts();
    expect(toasts.some((t) => t.mensaje.includes('Ya hay una caja abierta'))).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Caja abierta');
  });

  it('crear un movimiento lo envía al servidor y recarga la lista', () => {
    const fixture = crearPaginaAbierta();
    completarInput(fixture, '#mov-concepto', 'Pago a proveedor');
    completarInput(fixture, '#mov-monto', '250');
    enviarFormularioDe(fixture, '#mov-monto');

    const req = httpMock.expectOne(
      (r) => r.url.endsWith('/caja/movimientos') && r.method === 'POST',
    );
    expect(req.request.body).toEqual({
      tipo: 'ingreso',
      concepto: 'Pago a proveedor',
      monto: 250,
    });
    req.flush({
      id: 11,
      fecha: '2026-12-19 10:00:00',
      tipo: 'ingreso',
      concepto: 'Pago a proveedor',
      monto: 250,
      usuario: 'dontito',
    });

    reqActual().flush({ caja: cajaAbierta, resumen: resumenAbierto });
    reqMovimientos().flush({
      movimientos: [
        {
          id: 11,
          fecha: '2026-12-19 10:00:00',
          tipo: 'ingreso',
          concepto: 'Pago a proveedor',
          monto: 250,
          usuario: 'dontito',
        },
      ],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Pago a proveedor');
  });

  it('el arqueo muestra la diferencia previa y al cerrar muestra la oficial', () => {
    const fixture = crearPaginaAbierta();

    botonConTexto(fixture, 'Cerrar caja / arqueo').click();
    fixture.detectChanges();

    completarInput(fixture, '#caja-monto-real', '3400');
    expect(fixture.nativeElement.textContent).toContain('Faltante');

    enviarFormularioDe(fixture, '#caja-monto-real');
    botonConTexto(fixture, 'Sí, cerrar caja').click();
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.url.endsWith('/caja/cerrar') && r.method === 'POST');
    expect(req.request.body).toEqual({ monto_cierre_real: 3400, observaciones: null });
    req.flush({
      caja: { ...cajaAbierta, estado: 'cerrada', monto_cierre_real: 3400 },
      resumen: resumenAbierto,
      diferencia: -100,
    });

    reqActual().flush({ caja: null, resumen: null });
    reqHistorial().flush({ cajas: [], total: 0, pagina: 1, limite: 20 });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Caja cerrada');
    expect(texto).toContain('100,00');
  });
});
