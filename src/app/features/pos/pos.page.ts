import { Component, DestroyRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { Producto } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CajaService } from '../../services/caja.service';
import { ProductosService } from '../../services/productos.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { esPorPeso } from '../../shared/unidad-venta';
import { CantidadPesoDialog } from './cantidad-peso-dialog';
import { Carrito } from './carrito';
import { PaymentDialog } from './payment-dialog';
import { PosCatalogo } from './pos-catalogo';
import { PosEstadoCaja } from './pos-estado-caja';
import { PosTicket } from './pos-ticket';

const LIMITE_GRILLA = 50;

/**
 * Contenedor de la pantalla POS (Nueva venta):
 * coordina estado de caja, catálogo paginado, carrito y diálogos de peso/cobro.
 */
@Component({
  selector: 'app-pos-page',
  imports: [
    AppIcon,
    ConfirmDialog,
    FechaHoraPipe,
    PosEstadoCaja,
    PosCatalogo,
    PosTicket,
    PaymentDialog,
    CantidadPesoDialog,
  ],
  template: `
    @if (cargandoCaja() || errorCaja() || !cajaAbierta()) {
      <app-pos-estado-caja
        [cargando]="cargandoCaja()"
        [error]="errorCaja()"
        (reintentar)="verificarCaja()"
      />
    } @else {
      <div class="mx-auto w-full max-w-7xl pb-24 lg:pb-0">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 class="text-2xl font-bold text-stone-800">Nueva venta</h1>
            <p class="mt-1 flex items-center gap-2 text-sm text-stone-500">
              <span
                class="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-800"
              >
                <span class="h-2 w-2 rounded-full bg-brand-600"></span>
                Caja abierta
              </span>
              @if (aperturaCaja(); as apertura) {
                <span>desde el {{ apertura | fechaHora }}</span>
              }
            </p>
          </div>
          <button
            type="button"
            (click)="verificarCaja()"
            class="flex h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            <app-icon name="receipt" class="h-5 w-5" />
            Actualizar caja
          </button>
        </div>

        <div class="mt-6 grid items-start gap-6 lg:grid-cols-5">
          <app-pos-catalogo
            [productos]="productos()"
            [totalProductos]="totalProductos()"
            [cargandoProductos]="cargandoProductos()"
            [cargandoMas]="cargandoMas()"
            [errorProductos]="errorProductos()"
            [categorias]="categorias()"
            [categoriaActiva]="categoriaActiva()"
            [terminoBuscado]="terminoBuscado()"
            [cantidadesEnTicket]="carrito.cantidadesPorProducto()"
            (terminoCambiado)="alCambiarTermino($event)"
            (categoriaElegida)="elegirCategoria($event)"
            (filtrosLimpiados)="limpiarFiltros()"
            (productoAgregado)="agregar($event)"
            (enterBuscador)="agregarPrimero()"
            (verMas)="verMas()"
            (reintentar)="recargarGrilla()"
          />

          <app-pos-ticket
            [items]="carrito.items()"
            [total]="carrito.total()"
            [cantidadArticulos]="carrito.cantidadArticulos()"
            (cambiarCantidad)="carrito.fijarCantidad($event.productoId, $event.cantidad)"
            (quitarItem)="carrito.quitar($event)"
            (solicitarBorrarTodo)="confirmarBorrar.set(true)"
            (solicitarCobro)="mostrarCobro.set(true)"
          />
        </div>
      </div>
    }

    @if (confirmarBorrar()) {
      <app-confirm-dialog
        title="Borrar todo el ticket"
        message="Se van a quitar todos los productos anotados. Esta acción no se puede deshacer."
        confirmLabel="Sí, borrar todo"
        cancelLabel="Seguir vendiendo"
        [dangerous]="true"
        (confirmed)="borrarTodo()"
        (cancelled)="confirmarBorrar.set(false)"
      />
    }

    @if (mostrarCobro()) {
      <app-payment-dialog
        [total]="carrito.total()"
        [items]="carrito.toDtoItems()"
        (cobrada)="alTerminarCobro()"
        (cancelada)="mostrarCobro.set(false)"
        (sinCaja)="alQuedarseSinCaja()"
      />
    }

    @if (productoPesando(); as producto) {
      <app-cantidad-peso-dialog
        [producto]="producto"
        (confirmada)="alConfirmarPeso($event)"
        (cancelada)="cancelarPeso()"
      />
    }
  `,
})
export class PosPage implements OnInit {
  private readonly productosService = inject(ProductosService);
  private readonly cajaService = inject(CajaService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly carrito = new Carrito();

  protected readonly cargandoCaja = signal(true);
  protected readonly cajaAbierta = signal(false);
  protected readonly aperturaCaja = signal<string | null>(null);
  protected readonly errorCaja = signal<string | null>(null);

  protected readonly productos = signal<readonly Producto[]>([]);
  protected readonly totalProductos = signal(0);
  protected readonly paginaGrilla = signal(1);
  protected readonly cargandoProductos = signal(false);
  protected readonly cargandoMas = signal(false);
  protected readonly errorProductos = signal<string | null>(null);

  protected readonly categorias = signal<readonly string[]>([]);
  protected readonly categoriaActiva = signal<string | null>(null);
  protected readonly terminoBuscado = signal('');

  protected readonly mostrarCobro = signal(false);
  protected readonly confirmarBorrar = signal(false);
  protected readonly productoPesando = signal<Producto | null>(null);

  private readonly catalogo = viewChild(PosCatalogo);
  private cajaSub?: Subscription;
  private grillaSub?: Subscription;

  ngOnInit(): void {
    this.verificarCaja();
    this.cargarCategorias();
    this.recargarGrilla();
  }

  protected verificarCaja(): void {
    this.cajaSub?.unsubscribe();
    this.cargandoCaja.set(true);
    this.errorCaja.set(null);
    this.cajaSub = this.cajaService
      .actual()
      .pipe(
        finalize(() => this.cargandoCaja.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.cajaAbierta.set(respuesta.caja !== null);
          this.aperturaCaja.set(respuesta.caja?.fecha_apertura ?? null);
        },
        error: (err: unknown) => this.errorCaja.set(mensajeErrorHttp(err)),
      });
  }

  private cargarCategorias(): void {
    this.productosService
      .listar({ pagina: 1, limite: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          const distintas = new Set<string>();
          for (const producto of respuesta.productos) {
            if (producto.categoria) distintas.add(producto.categoria);
          }
          this.categorias.set([...distintas].sort((a, b) => a.localeCompare(b, 'es')));
        },
        error: () => {
          // Sin chips alcanzan "Todos" + buscador; la grilla muestra su propio error si falla.
        },
      });
  }

  protected recargarGrilla(): void {
    this.cargarPagina(1, true);
  }

  protected verMas(): void {
    this.cargarPagina(this.paginaGrilla() + 1, false);
  }

  private cargarPagina(pagina: number, reemplazar: boolean): void {
    this.grillaSub?.unsubscribe();
    if (reemplazar) {
      this.cargandoProductos.set(true);
      this.cargandoMas.set(false);
    } else {
      this.cargandoMas.set(true);
    }
    this.errorProductos.set(null);
    const parametros = {
      pagina,
      limite: LIMITE_GRILLA,
      ...(this.terminoBuscado() ? { q: this.terminoBuscado() } : {}),
      ...(this.categoriaActiva() ? { categoria: this.categoriaActiva() as string } : {}),
    };
    this.grillaSub = this.productosService
      .listar(parametros)
      .pipe(
        finalize(() => {
          this.cargandoProductos.set(false);
          this.cargandoMas.set(false);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          if (reemplazar) {
            this.productos.set(respuesta.productos);
          } else {
            const conocidos = new Set(this.productos().map((p) => p.id));
            this.productos.update((actuales) => [
              ...actuales,
              ...respuesta.productos.filter((p) => !conocidos.has(p.id)),
            ]);
          }
          this.totalProductos.set(respuesta.total);
          this.paginaGrilla.set(respuesta.pagina);
        },
        error: (err: unknown) => this.errorProductos.set(mensajeErrorHttp(err)),
      });
  }

  protected alCambiarTermino(termino: string): void {
    this.terminoBuscado.set(termino);
    this.recargarGrilla();
  }

  protected elegirCategoria(categoria: string | null): void {
    this.categoriaActiva.set(categoria);
    this.recargarGrilla();
  }

  protected limpiarFiltros(): void {
    this.categoriaActiva.set(null);
    this.terminoBuscado.set('');
    this.recargarGrilla();
  }

  protected agregar(producto: Producto): void {
    if (esPorPeso(producto.unidad_venta)) {
      this.productoPesando.set(producto);
      return;
    }
    this.carrito.agregar(producto);
  }

  protected agregarPrimero(): void {
    const primero = this.productos()[0];
    if (!primero) return;
    if (esPorPeso(primero.unidad_venta)) {
      this.productoPesando.set(primero);
    } else {
      this.carrito.agregar(primero);
    }
    this.catalogo()?.limpiarBuscador();
    if (!esPorPeso(primero.unidad_venta)) {
      this.catalogo()?.enfocarBuscador();
    }
  }

  protected alConfirmarPeso(cantidadKg: number): void {
    const producto = this.productoPesando();
    if (!producto) return;
    this.carrito.agregar(producto, cantidadKg);
    this.productoPesando.set(null);
    this.catalogo()?.enfocarBuscador();
  }

  protected cancelarPeso(): void {
    this.productoPesando.set(null);
    this.catalogo()?.enfocarBuscador();
  }

  protected borrarTodo(): void {
    this.confirmarBorrar.set(false);
    this.carrito.limpiar();
    this.toasts.info('Ticket vaciado.');
  }

  protected alTerminarCobro(): void {
    this.carrito.limpiar();
    this.mostrarCobro.set(false);
    this.catalogo()?.enfocarBuscador();
  }

  protected alQuedarseSinCaja(): void {
    this.mostrarCobro.set(false);
    this.cajaAbierta.set(false);
    this.aperturaCaja.set(null);
    this.toasts.error('No hay una caja abierta. Abrí la caja antes de vender.');
  }
}
