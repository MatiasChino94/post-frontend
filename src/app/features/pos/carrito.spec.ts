import { Producto, UnidadVenta } from '../../core/models';
import { Carrito, redondear2, subtotalLinea } from './carrito';

function producto(precio: number, id = 1, unidadVenta: UnidadVenta = 'unidad'): Producto {
  return {
    id,
    nombre: 'Yerba Mate Suave 1 kg',
    precio,
    unidad_venta: unidadVenta,
    codigo_barras: null,
    categoria: 'Almacén',
    imagen_url: null,
    activo: true,
    created_at: '2026-12-19 09:00:00',
    updated_at: '2026-12-19 09:00:00',
  };
}

describe('Carrito', () => {
  it('agregar suma unidades del mismo producto en una sola línea', () => {
    const carrito = new Carrito();
    carrito.agregar(producto(1000));
    carrito.agregar(producto(1000));

    expect(carrito.items().length).toBe(1);
    expect(carrito.items()[0]?.cantidad).toBe(2);
    expect(carrito.total()).toBe(2000);
    expect(carrito.cantidadArticulos()).toBe(2);
  });

  it('admite cantidades decimales (peso) y conserva hasta 9 decimales', () => {
    const carrito = new Carrito();
    carrito.agregar(producto(2200), 0.5);
    carrito.agregar(producto(2200), 0.25);

    expect(carrito.items()[0]?.cantidad).toBe(0.75);
    expect(carrito.total()).toBe(1650);
  });

  it('conserva cantidades de peso con decimales largos para respetar el monto exacto', () => {
    const carrito = new Carrito();
    carrito.agregar(producto(7000, 1, 'kg'), 0.142857);

    expect(carrito.items()[0]?.cantidad).toBe(0.142857);
    // 7.000 × 0,142857 = 999,999 → 1.000,00
    expect(carrito.total()).toBe(1000);

    carrito.agregar(producto(7000, 1, 'kg'), 0.142857);
    expect(carrito.items()[0]?.cantidad).toBe(0.285714);
    expect(carrito.total()).toBe(2000);
  });

  it('el subtotal de línea redondea a 2 decimales igual que el back', () => {
    const carrito = new Carrito();
    carrito.agregar(producto(10.1), 0.333);

    const item = carrito.items()[0];
    expect(item).toBeDefined();
    if (!item) return;
    // 10,10 × 0,333 = 3,3633 → 3,36
    expect(subtotalLinea(item)).toBe(3.36);
    expect(carrito.total()).toBe(3.36);
    expect(redondear2(2.005)).toBe(2.01);
  });

  it('fijarCantidad en 0 o inválida quita la línea; limpiar vacía el ticket', () => {
    const carrito = new Carrito();
    carrito.agregar(producto(500));
    carrito.agregar(producto(700, 2));

    carrito.fijarCantidad(1, 0);
    expect(carrito.items().map((i) => i.productoId)).toEqual([2]);

    carrito.fijarCantidad(2, Number.NaN);
    expect(carrito.hayItems()).toBe(false);

    carrito.agregar(producto(300, 3));
    carrito.limpiar();
    expect(carrito.items()).toEqual([]);
    expect(carrito.total()).toBe(0);
  });

  it('conserva la unidad de venta del producto en la línea del ticket', () => {
    const carrito = new Carrito();
    carrito.agregar(producto(12500, 1, 'kg'), 0.25);
    carrito.agregar(producto(2950, 2, 'unidad'), 2);

    const [kg, unidad] = carrito.items();
    expect(kg?.unidadVenta).toBe('kg');
    expect(kg?.cantidad).toBe(0.25);
    expect(unidad?.unidadVenta).toBe('unidad');
    // Vista previa: 12.500 × 0,25 + 2.950 × 2
    expect(carrito.total()).toBe(9025);
  });

  it('toDtoItems produce el formato que espera el back', () => {
    const carrito = new Carrito();
    carrito.agregar(producto(850, 4), 2);
    carrito.agregar(producto(120, 5), 0.5);

    expect(carrito.toDtoItems()).toEqual([
      { producto_id: 4, cantidad: 2 },
      { producto_id: 5, cantidad: 0.5 },
    ]);
  });
});
