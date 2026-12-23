import { computed, signal } from '@angular/core';
import { Producto, UnidadVenta, VentaItemDto } from '../../core/models';
import { normalizarUnidad } from '../../shared/unidad-venta';

export interface ItemCarrito {
  readonly productoId: number;
  readonly nombre: string;
  readonly precioUnitario: number;
  readonly cantidad: number;
  readonly unidadVenta: UnidadVenta;
  readonly categoria: string | null;
  readonly imagenUrl: string | null;
}

/** Mismo redondeo que `utils/dinero.js` del back. */
export function redondear2(valor: number): number {
  return Math.round(valor * 100) / 100;
}

export function redondear3(valor: number): number {
  return Math.round(valor * 1000) / 1000;
}

/** Subtotal de una línea tal como lo calcula el servidor: round2(precio × cantidad). */
export function subtotalLinea(item: ItemCarrito): number {
  return redondear2(item.precioUnitario * item.cantidad);
}

/**
 * Ticket de la venta en curso. El total acá es *vista previa*:
 * el oficial lo recalcula el back con los precios actuales de DB.
 * Las cantidades admiten hasta 3 decimales (venta por peso/granel).
 */
export class Carrito {
  private readonly itemsSig = signal<readonly ItemCarrito[]>([]);

  readonly items = this.itemsSig.asReadonly();

  readonly total = computed(() =>
    redondear2(this.itemsSig().reduce((suma, item) => suma + subtotalLinea(item), 0)),
  );

  readonly cantidadArticulos = computed(() =>
    redondear3(this.itemsSig().reduce((suma, item) => suma + item.cantidad, 0)),
  );

  readonly hayItems = computed(() => this.itemsSig().length > 0);

  agregar(producto: Producto, cantidad = 1): void {
    const suma = redondear3(cantidad);
    if (!Number.isFinite(suma) || suma <= 0) return;
    const existente = this.itemsSig().find((item) => item.productoId === producto.id);
    if (!existente) {
      this.itemsSig.update((items) => [
        ...items,
        {
          productoId: producto.id,
          nombre: producto.nombre,
          precioUnitario: redondear2(producto.precio),
          cantidad: suma,
          unidadVenta: normalizarUnidad(producto.unidad_venta),
          categoria: producto.categoria,
          imagenUrl: producto.imagen_url,
        },
      ]);
      return;
    }
    this.fijarCantidad(existente.productoId, existente.cantidad + suma);
  }

  /** Fija la cantidad (3 decimales). Cantidad inválida o ≤ 0 quita la línea. */
  fijarCantidad(productoId: number, cantidad: number): void {
    const limpia = redondear3(cantidad);
    this.itemsSig.update((items) =>
      !Number.isFinite(limpia) || limpia <= 0
        ? items.filter((item) => item.productoId !== productoId)
        : items.map((item) =>
            item.productoId === productoId ? { ...item, cantidad: limpia } : item,
          ),
    );
  }

  cantidadDe(productoId: number): number {
    return this.itemsSig().find((item) => item.productoId === productoId)?.cantidad ?? 0;
  }

  quitar(productoId: number): void {
    this.itemsSig.update((items) => items.filter((item) => item.productoId !== productoId));
  }

  limpiar(): void {
    this.itemsSig.set([]);
  }

  toDtoItems(): readonly VentaItemDto[] {
    return this.itemsSig().map((item) => ({
      producto_id: item.productoId,
      cantidad: item.cantidad,
    }));
  }
}
