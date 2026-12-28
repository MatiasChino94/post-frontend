import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductosPage } from './productos.page';

const productoConFoto = {
  id: 1,
  nombre: 'Jamón Cocido 200 g',
  precio: 2950,
  unidad_venta: 'unidad',
  codigo_barras: '7790001',
  categoria: 'Fiambres',
  imagen_url: '/uploads/productos/producto-1-123.jpg',
  activo: true,
  created_at: '2026-12-19 09:00:00',
  updated_at: '2026-12-19 09:00:00',
};

const productoSinFoto = {
  ...productoConFoto,
  id: 2,
  nombre: 'Pan Lactal Blanco',
  precio: 2600,
  codigo_barras: null,
  categoria: 'Panadería',
  imagen_url: null,
};

const productoPorKg = {
  ...productoConFoto,
  id: 3,
  nombre: 'Jamón Cocido a granel',
  precio: 12500,
  unidad_venta: 'kg',
  codigo_barras: null,
  categoria: 'Fiambres',
  imagen_url: null,
};

function completarInput(
  fixture: ComponentFixture<ProductosPage>,
  selector: string,
  valor: string,
): void {
  const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  expect(input).not.toBeNull();
  input.value = valor;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
}

function enviarFormularioDe(fixture: ComponentFixture<ProductosPage>, selectorCampo: string): void {
  const campo = fixture.nativeElement.querySelector(selectorCampo) as HTMLElement;
  const form = campo.closest('form') as HTMLFormElement;
  expect(form).not.toBeNull();
  form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  fixture.detectChanges();
}

function botonConTexto(fixture: ComponentFixture<ProductosPage>, texto: string): HTMLButtonElement {
  const botones: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const boton = botones.find((b) => b.textContent?.includes(texto) ?? false);
  expect(boton).not.toBeUndefined();
  return boton as HTMLButtonElement;
}

describe('ProductosPage', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    // jsdom/Vitest no puede crear object URLs desde Blobs; se simula la API.
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:foto-falsa');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      imports: [ProductosPage],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function reqListar() {
    return httpMock.expectOne((r) => r.url.endsWith('/productos') && r.method === 'GET');
  }

  function crearPagina(
    productos: readonly (typeof productoConFoto | typeof productoPorKg)[] = [
      productoConFoto,
      productoSinFoto,
    ],
  ): ComponentFixture<ProductosPage> {
    const fixture = TestBed.createComponent(ProductosPage);
    fixture.detectChanges();
    reqListar().flush({
      productos,
      total: productos.length,
      pagina: 1,
      limite: 50,
    });
    fixture.detectChanges();
    return fixture;
  }

  function elegirUnidad(
    fixture: ComponentFixture<ProductosPage>,
    unidad: 'unidad' | 'kg',
    contenedor?: string,
  ): void {
    const raiz = contenedor
      ? fixture.nativeElement.querySelector(contenedor)
      : fixture.nativeElement;
    const radio = raiz.querySelector(
      `input[type="radio"][value="${unidad}"]`,
    ) as HTMLInputElement | null;
    expect(radio).not.toBeNull();
    radio?.click();
    fixture.detectChanges();
  }

  it('muestra la lista con foto prefijada al origen y placeholder cuando falta', () => {
    const fixture = crearPagina();

    const imagenes: HTMLImageElement[] = Array.from(fixture.nativeElement.querySelectorAll('img'));
    expect(imagenes.length).toBe(1);
    expect(imagenes[0]?.getAttribute('src')).toContain(
      'http://127.0.0.1:3000/uploads/productos/producto-1-123.jpg',
    );

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Jamón Cocido 200 g');
    expect(texto).toContain('Fiambres');
    expect(texto).toContain('Pan Lactal Blanco');
  });

  it('el alta envía el producto y limpia el formulario', () => {
    const fixture = crearPagina();
    completarInput(fixture, '#prod-nombre', 'Aceite de Girasol 900 ml');
    completarInput(fixture, '#prod-precio', '2500');
    enviarFormularioDe(fixture, '#prod-nombre');

    const req = httpMock.expectOne((r) => r.url.endsWith('/productos') && r.method === 'POST');
    expect(req.request.body).toEqual({
      nombre: 'Aceite de Girasol 900 ml',
      precio: 2500,
      unidad_venta: 'unidad',
      codigo_barras: null,
      categoria: null,
    });
    req.flush({ ...productoSinFoto, id: 9, nombre: 'Aceite de Girasol 900 ml', precio: 2500 });

    reqListar().flush({ productos: [productoConFoto], total: 1, pagina: 1, limite: 50 });
    fixture.detectChanges();

    const nombre = fixture.nativeElement.querySelector('#prod-nombre') as HTMLInputElement;
    expect(nombre.value).toBe('');
  });

  it('el alta con foto elegida sube el archivo multipart al producto creado', () => {
    const fixture = crearPagina();
    completarInput(fixture, '#prod-nombre', 'Queso Cremoso 500 g');
    completarInput(fixture, '#prod-precio', '4200');

    const archivo = new File(['fake-png'], 'queso.png', { type: 'image/png' });
    const inputFoto = fixture.nativeElement.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(inputFoto, 'files', { value: [archivo], configurable: true });
    inputFoto.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    enviarFormularioDe(fixture, '#prod-nombre');

    const reqCrear = httpMock.expectOne((r) => r.url.endsWith('/productos') && r.method === 'POST');
    reqCrear.flush({ ...productoSinFoto, id: 9, nombre: 'Queso Cremoso 500 g', precio: 4200 });

    const reqFoto = httpMock.expectOne(
      (r) => r.url.endsWith('/productos/9/foto') && r.method === 'POST',
    );
    const cuerpo = reqFoto.request.body as FormData;
    expect(cuerpo).toBeInstanceOf(FormData);
    expect(cuerpo.get('foto')).toBe(archivo);
    reqFoto.flush({ id: 9, imagen_url: '/uploads/productos/producto-9-456.png' });

    reqListar().flush({ productos: [productoConFoto], total: 1, pagina: 1, limite: 50 });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-producto-dialog')).toBeNull();
  });

  it('modificar abre el popup, guarda con PUT y refresca la lista', () => {
    const fixture = crearPagina();

    botonConTexto(fixture, 'Modificar').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('app-producto-dialog')).not.toBeNull();

    // El popup está en el mismo DOM: sus campos tienen ids edit-*.
    completarInput(fixture, '#edit-precio', '3100');
    enviarFormularioDe(fixture, '#edit-precio');

    const req = httpMock.expectOne((r) => r.url.endsWith('/productos/1') && r.method === 'PUT');
    expect(req.request.body).toEqual({
      nombre: 'Jamón Cocido 200 g',
      precio: 3100,
      unidad_venta: 'unidad',
      codigo_barras: '7790001',
      categoria: 'Fiambres',
    });
    req.flush({ ...productoConFoto, precio: 3100 });

    reqListar().flush({
      productos: [{ ...productoConFoto, precio: 3100 }],
      total: 1,
      pagina: 1,
      limite: 50,
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-producto-dialog')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Jamón Cocido 200 g');
  });

  it('el alta por kilogramo envía unidad_venta kg y cambia la etiqueta del precio', () => {
    const fixture = crearPagina();
    completarInput(fixture, '#prod-nombre', 'Jamón Cocido a granel');
    elegirUnidad(fixture, 'kg');
    expect(fixture.nativeElement.textContent).toContain('Precio por kg ($)');
    completarInput(fixture, '#prod-precio', '12500');
    enviarFormularioDe(fixture, '#prod-nombre');

    const req = httpMock.expectOne((r) => r.url.endsWith('/productos') && r.method === 'POST');
    expect(req.request.body).toEqual({
      nombre: 'Jamón Cocido a granel',
      precio: 12500,
      unidad_venta: 'kg',
      codigo_barras: null,
      categoria: null,
    });
    req.flush({ ...productoPorKg, id: 9, nombre: 'Jamón Cocido a granel', precio: 12500 });

    reqListar().flush({
      productos: [productoPorKg],
      total: 1,
      pagina: 1,
      limite: 50,
    });
    fixture.detectChanges();

    // Tras guardar, el formulario vuelve a "Por unidad" y limpia el nombre.
    const nombre = fixture.nativeElement.querySelector('#prod-nombre') as HTMLInputElement;
    expect(nombre.value).toBe('');
    const radioUnidad = fixture.nativeElement.querySelector(
      'input[type="radio"][value="unidad"]',
    ) as HTMLInputElement;
    expect(radioUnidad.checked).toBe(true);
  });

  it('la lista marca los productos por kg con chip y precio por kg', () => {
    const fixture = crearPagina([productoPorKg, productoConFoto]);
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Por kg');
    expect(texto).toContain('12.500,00');
    expect(texto).toContain('/ kg');
    // El producto por unidad no lleva el chip.
    const filas: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('li'));
    const filaUnidad = filas.find((li) => li.textContent?.includes('Jamón Cocido 200 g'));
    expect(filaUnidad?.textContent).not.toContain('Por kg');
  });

  it('el popup de edición precarga la unidad y permite cambiarla a kg', () => {
    const fixture = crearPagina([productoConFoto]);
    botonConTexto(fixture, 'Modificar').click();
    fixture.detectChanges();

    const radioUnidad = fixture.nativeElement.querySelector(
      'app-producto-dialog input[type="radio"][value="unidad"]',
    ) as HTMLInputElement;
    expect(radioUnidad.checked).toBe(true);

    elegirUnidad(fixture, 'kg', 'app-producto-dialog');
    expect(fixture.nativeElement.textContent).toContain('Precio por kg ($)');
    enviarFormularioDe(fixture, '#edit-precio');

    const req = httpMock.expectOne((r) => r.url.endsWith('/productos/1') && r.method === 'PUT');
    expect(req.request.body).toEqual({
      nombre: 'Jamón Cocido 200 g',
      precio: 2950,
      unidad_venta: 'kg',
      codigo_barras: '7790001',
      categoria: 'Fiambres',
    });
    req.flush({ ...productoConFoto, unidad_venta: 'kg' });

    reqListar().flush({
      productos: [{ ...productoConFoto, unidad_venta: 'kg' }],
      total: 1,
      pagina: 1,
      limite: 50,
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Por kg');
  });

  it('la búsqueda espera 300 ms (debounce) antes de pedir al servidor', () => {
    vi.useFakeTimers();
    const fixture = crearPagina();

    completarInput(fixture, '#buscar-producto', 'yerba');
    httpMock.expectNone((r) => r.url.endsWith('/productos') && r.params.get('q') === 'yerba');

    vi.advanceTimersByTime(300);
    fixture.detectChanges();

    const req = httpMock.expectOne((r) => r.params.get('q') === 'yerba');
    expect(req.request.params.get('pagina')).toBe('1');
    req.flush({ productos: [], total: 0, pagina: 1, limite: 50 });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Sin resultados para «yerba»');
  });
});
