import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProductosService } from './productos.service';

describe('ProductosService', () => {
  let httpMock: HttpTestingController;
  let service: ProductosService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    service = TestBed.inject(ProductosService);
  });

  afterEach(() => httpMock.verify());

  it('listar arma la URL con query params (q, pagina, limite)', () => {
    service.listar({ q: 'yerba', pagina: 2, limite: 50 }).subscribe();

    const req = httpMock.expectOne((r) => r.url.endsWith('/productos'));
    expect(req.request.params.get('q')).toBe('yerba');
    expect(req.request.params.get('pagina')).toBe('2');
    expect(req.request.params.get('limite')).toBe('50');
    req.flush({ productos: [], total: 0, pagina: 2, limite: 50 });
  });

  it('incluir_inactivos=true se traduce a 1 y false se omite', () => {
    service.listar({ incluir_inactivos: true }).subscribe();
    const reqTrue = httpMock.expectOne((r) => r.url.endsWith('/productos'));
    expect(reqTrue.request.params.get('incluir_inactivos')).toBe('1');
    reqTrue.flush({ productos: [], total: 0, pagina: 1, limite: 50 });

    service.listar({ incluir_inactivos: false }).subscribe();
    const reqFalse = httpMock.expectOne((r) => r.url.endsWith('/productos'));
    expect(reqFalse.request.params.has('incluir_inactivos')).toBe(false);
    reqFalse.flush({ productos: [], total: 0, pagina: 1, limite: 50 });
  });
});
