/**
 * Modelos espejo exacto de la API (ver ../post-backend/docs/GUIA_BACKEND.md §5-7).
 * Ojo: el back ya normaliza algunos enteros de SQLite a booleanos
 * (`activo`, `anulada`) — acá se tipan como boolean, no como number.
 */

// --- Auth ---

export interface Credenciales {
  readonly usuario: string;
  readonly password: string;
}

export interface UsuarioSesion {
  readonly id: number;
  readonly usuario: string;
}

export interface LoginRespuesta {
  readonly token: string;
  readonly usuario: UsuarioSesion;
}

export interface UsuarioMe {
  readonly id: number;
  readonly usuario: string;
  readonly created_at: string;
}

// --- Paginación ---

export interface ParametrosPaginacion {
  readonly pagina?: number;
  readonly limite?: number;
}

// --- Productos ---

export type UnidadVenta = 'unidad' | 'kg';

export interface Producto {
  readonly id: number;
  readonly nombre: string;
  readonly precio: number;
  readonly unidad_venta: UnidadVenta;
  readonly codigo_barras: string | null;
  readonly categoria: string | null;
  readonly imagen_url: string | null;
  readonly activo: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ProductoDto {
  readonly nombre: string;
  readonly precio: number;
  readonly unidad_venta?: UnidadVenta;
  readonly codigo_barras?: string | null;
  readonly categoria?: string | null;
}

export interface ListarProductosParametros extends ParametrosPaginacion {
  readonly q?: string;
  readonly categoria?: string;
  readonly incluir_inactivos?: boolean;
}

export interface ProductosRespuesta {
  readonly productos: readonly Producto[];
  readonly total: number;
  readonly pagina: number;
  readonly limite: number;
}

export interface ProductoActivoRespuesta {
  readonly id: number;
  readonly activo: boolean;
}

export interface FotoProductoRespuesta {
  readonly id: number;
  readonly imagen_url: string;
}

// --- Ventas ---

export type MetodoPago = 'efectivo' | 'tarjeta' | 'transferencia';
export type MetodoVenta = MetodoPago | 'mixto';

export interface VentaItemDto {
  readonly producto_id: number;
  readonly cantidad: number;
}

export interface VentaPagoDto {
  readonly metodo: MetodoPago;
  readonly monto: number;
  /** Solo para efectivo: billete que entrega el cliente. */
  readonly monto_recibido?: number | null;
}

export interface CrearVentaDto {
  readonly items: readonly VentaItemDto[];
  readonly pagos: readonly VentaPagoDto[];
  readonly idempotency_key?: string | null;
}

export interface VentaPago {
  readonly metodo: MetodoPago;
  readonly monto: number;
  readonly monto_recibido: number | null;
  readonly vuelto: number | null;
}

export interface VentaItem {
  readonly producto_id: number;
  readonly nombre_producto: string;
  readonly cantidad: number;
  readonly unidad_venta: UnidadVenta;
  readonly precio_unitario: number;
  readonly subtotal: number;
}

export interface Venta {
  readonly id: number;
  readonly fecha: string;
  readonly metodo_pago: MetodoVenta;
  readonly total: number;
  readonly anulada: boolean;
  readonly caja_apertura_id: number | null;
  readonly usuario_id: number | null;
  readonly usuario: string | null;
  readonly items: readonly VentaItem[];
  readonly pagos: readonly VentaPago[];
  readonly vuelto: number | null;
}

export interface VentaResumen {
  readonly id: number;
  readonly fecha: string;
  readonly metodo_pago: MetodoVenta;
  readonly total: number;
  readonly anulada: boolean;
  readonly caja_apertura_id: number | null;
  readonly usuario_id: number | null;
  readonly usuario: string | null;
}

export interface ListarVentasParametros extends ParametrosPaginacion {
  readonly desde?: string;
  readonly hasta?: string;
  readonly metodo_pago?: MetodoVenta;
  readonly incluir_anuladas?: boolean;
}

export interface VentasRespuesta {
  readonly ventas: readonly VentaResumen[];
  readonly total: number;
  readonly pagina: number;
  readonly limite: number;
  readonly desde: string;
  readonly hasta: string;
}

// --- Caja ---

export type EstadoCaja = 'abierta' | 'cerrada';
export type TipoMovimientoCaja = 'ingreso' | 'egreso';

export interface CajaApertura {
  readonly id: number;
  readonly fecha_apertura: string;
  readonly fecha_cierre: string | null;
  readonly estado: EstadoCaja;
  readonly monto_inicial: number;
  readonly monto_cierre_real: number | null;
  readonly usuario_apertura_id: number | null;
  readonly usuario_cierre_id: number | null;
  readonly observaciones: string | null;
}

export interface ResumenCaja {
  readonly cantidad_ventas: number;
  readonly total: number;
  readonly por_metodo: Readonly<Record<MetodoPago, number>>;
  readonly vuelto_entregado: number;
  readonly movimientos: {
    readonly cantidad: number;
    readonly ingresos: number;
    readonly egresos: number;
  };
  readonly efectivo_esperado: number;
}

export interface CajaActualRespuesta {
  readonly caja: CajaApertura | null;
  readonly resumen: ResumenCaja | null;
}

export interface AbrirCajaDto {
  readonly monto_inicial?: number;
}

export interface CajaMovimiento {
  readonly id: number;
  readonly fecha: string;
  readonly tipo: TipoMovimientoCaja;
  readonly concepto: string;
  readonly monto: number;
  readonly usuario: string | null;
}

export interface CrearMovimientoDto {
  readonly tipo: TipoMovimientoCaja;
  readonly concepto: string;
  readonly monto: number;
}

export interface CerrarCajaDto {
  readonly monto_cierre_real: number;
  readonly observaciones?: string | null;
}

export interface CerrarCajaRespuesta {
  readonly caja: CajaApertura;
  readonly resumen: ResumenCaja;
  readonly diferencia: number;
}

export interface CajaHistorial {
  readonly id: number;
  readonly fecha_apertura: string;
  readonly fecha_cierre: string | null;
  readonly monto_inicial: number;
  readonly monto_cierre_real: number | null;
  readonly observaciones: string | null;
  readonly usuario_apertura: string | null;
  readonly usuario_cierre: string | null;
  readonly cantidad_ventas: number;
  readonly total_vendido: number;
  readonly efectivo: number;
  readonly ingresos: number;
  readonly egresos: number;
  readonly efectivo_esperado: number;
  readonly diferencia: number | null;
}

export interface HistorialCajasRespuesta {
  readonly cajas: readonly CajaHistorial[];
  readonly total: number;
  readonly pagina: number;
  readonly limite: number;
}

// --- Reportes ---

export interface RangoFechasParametros {
  readonly desde?: string;
  readonly hasta?: string;
}

export interface PorMetodo {
  readonly efectivo: number;
  readonly tarjeta: number;
  readonly transferencia: number;
}

export interface ResumenReportes {
  readonly desde: string;
  readonly hasta: string;
  readonly cantidad_ventas: number;
  readonly total: number;
  readonly ticket_promedio: number;
  readonly por_metodo: PorMetodo;
  readonly anuladas: {
    readonly cantidad: number;
    readonly total: number;
  };
}

export interface ReportePorDia {
  readonly desde: string;
  readonly hasta: string;
  readonly dias: readonly {
    readonly dia: string;
    readonly cantidad_ventas: number;
    readonly total: number;
    readonly por_metodo: PorMetodo;
  }[];
}

export interface ReporteTopProductos {
  readonly desde: string;
  readonly hasta: string;
  readonly productos: readonly {
    readonly producto_id: number;
    readonly nombre_producto: string;
    readonly unidad_venta: UnidadVenta;
    readonly cantidad: number;
    readonly total: number;
  }[];
}
