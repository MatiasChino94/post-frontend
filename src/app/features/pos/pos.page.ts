import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { urlImagen } from '../../core/api.config';
import { Producto } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CajaService } from '../../services/caja.service';
import { ProductosService } from '../../services/productos.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import {
  esPorPeso,
  formatearGramos,
  formatearKg,
  gramosDesdeKg,
  kgDesdeGramos,
} from '../../shared/unidad-venta';
import { CantidadPesoDialog } from './cantidad-peso-dialog';
import { Carrito, ItemCarrito, subtotalLinea } from './carrito';
import { PaymentDialog } from './payment-dialog';

const LIMITE_GRILLA = 50;

/**
 * POS — Nueva venta (según `docs/referencias/modelo_prueba_pagina_principal.JPG`):
 * buscador con foco + grilla a la izquierda, ticket a la derecha.
 * Sin caja abierta el POS queda bloqueado con acceso a `/caja`.
 * El total y el vuelto oficiales los devuelve el back; acá solo hay vista previa.
 */
@Component({
  selector: 'app-pos-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AppIcon,
    ConfirmDialog,
    MonedaPipe,
    FechaHoraPipe,
    PaymentDialog,
    CantidadPesoDialog,
  ],
  template: `
    @if (cargandoCaja()) {
      <div class="animate-pulse" aria-label="Cargando caja">
        <div class="h-10 w-64 rounded-xl bg-stone-200"></div>
        <div class="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div class="h-56 rounded-2xl bg-white"></div>
          <div class="h-56 rounded-2xl bg-white"></div>
          <div class="h-56 rounded-2xl bg-white"></div>
        </div>
      </div>
    } @else if (errorCaja()) {
      <div
        class="mx-auto max-w-lg rounded-2xl border border-danger-600/30 bg-white p-8 text-center"
        role="alert"
      >
        <p class="text-lg font-bold text-danger-700">No se pudo verificar el estado de la caja.</p>
        <p class="mt-2 text-sm text-stone-500">{{ errorCaja() }}</p>
        <button
          type="button"
          (click)="verificarCaja()"
          class="mt-5 h-12 rounded-xl bg-brand-600 px-6 text-base font-bold text-white hover:opacity-90"
        >
          Reintentar
        </button>
      </div>
    } @else if (!cajaAbierta()) {
      <div
        class="mx-auto max-w-lg rounded-2xl border border-peach-300 bg-white p-8 text-center"
        role="alert"
      >
        <span
          class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-peach-100 text-peach-800"
        >
          <app-icon name="lock" class="h-9 w-9" />
        </span>
        <h1 class="mt-4 text-2xl font-bold text-stone-800">No hay una caja abierta</h1>
        <p class="mt-2 text-sm text-stone-600">
          Para vender primero hay que abrir la caja del turno con el efectivo inicial.
        </p>
        <div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <a
            routerLink="/caja"
            class="flex h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-base font-bold text-white hover:opacity-90"
          >
            <app-icon name="calculator" class="h-5 w-5" />
            Ir a abrir la caja
          </a>
          <button
            type="button"
            (click)="verificarCaja()"
            class="h-12 rounded-xl border border-stone-300 bg-white px-6 text-base font-semibold text-stone-700 hover:bg-stone-50"
          >
            Ya la abrí, actualizar
          </button>
        </div>
      </div>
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
          <section class="lg:col-span-3" aria-label="Buscar y agregar productos">
            <div class="relative">
              <span
                class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400"
              >
                <app-icon name="search" class="h-5 w-5" />
              </span>
              <input
                #buscadorInput
                id="pos-buscador"
                type="search"
                [formControl]="busqueda"
                (keydown.enter)="agregarPrimero()"
                placeholder="Buscar producto (ej. yerba, pan, leche)… Enter agrega el primero"
                aria-label="Buscar producto por nombre"
                class="h-13 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-10 text-base shadow-sm"
              />
            </div>

            @if (categorias().length > 0) {
              <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por sección">
                <button
                  type="button"
                  (click)="elegirCategoria(null)"
                  [attr.aria-pressed]="categoriaActiva() === null"
                  class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
                  [class.bg-ink-800]="categoriaActiva() === null"
                  [class.text-white]="categoriaActiva() === null"
                  [class.border]="categoriaActiva() !== null"
                  [class.border-stone-300]="categoriaActiva() !== null"
                  [class.bg-white]="categoriaActiva() !== null"
                  [class.text-stone-700]="categoriaActiva() !== null"
                >
                  <app-icon name="grid" class="h-4 w-4" />
                  Todos
                </button>
                @for (categoria of categorias(); track categoria) {
                  <button
                    type="button"
                    (click)="elegirCategoria(categoria)"
                    [attr.aria-pressed]="categoriaActiva() === categoria"
                    class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
                    [class.bg-ink-800]="categoriaActiva() === categoria"
                    [class.text-white]="categoriaActiva() === categoria"
                    [class.border]="categoriaActiva() !== categoria"
                    [class.border-stone-300]="categoriaActiva() !== categoria"
                    [class.bg-white]="categoriaActiva() !== categoria"
                    [class.text-stone-700]="categoriaActiva() !== categoria"
                  >
                    <app-icon name="tag" class="h-4 w-4" />
                    {{ categoria }}
                  </button>
                }
              </div>
            }

            @if (errorProductos()) {
              <div class="mt-5 rounded-2xl border border-danger-600/30 bg-white p-6" role="alert">
                <p class="font-semibold text-danger-700">No se pudieron cargar los productos.</p>
                <p class="mt-1 text-sm text-stone-500">{{ errorProductos() }}</p>
                <button
                  type="button"
                  (click)="recargarGrilla()"
                  class="mt-4 h-11 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:opacity-90"
                >
                  Reintentar
                </button>
              </div>
            } @else if (cargandoProductos()) {
              <div
                class="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                aria-label="Cargando productos"
              >
                @for (i of [1, 2, 3, 4, 5, 6]; track i) {
                  <div
                    class="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white"
                  ></div>
                }
              </div>
            } @else if (productos().length === 0) {
              <div class="mt-5 rounded-2xl border border-stone-200 bg-white p-8 text-center">
                @if (terminoBuscado() || categoriaActiva()) {
                  <p class="font-semibold text-stone-800">
                    Sin productos para mostrar con ese filtro.
                  </p>
                  <p class="mt-1 text-sm text-stone-500">
                    Probá con otro nombre o limpiá los filtros.
                  </p>
                  <button
                    type="button"
                    (click)="limpiarFiltros()"
                    class="mt-4 h-11 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    Limpiar filtros
                  </button>
                } @else {
                  <p class="font-semibold text-stone-800">Todavía no hay productos activos.</p>
                  <p class="mt-1 text-sm text-stone-500">
                    Cargá productos desde
                    <a routerLink="/productos" class="font-semibold text-brand-700 hover:underline"
                      >Productos y Precios</a
                    >.
                  </p>
                }
              </div>
            } @else {
              <div class="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                @for (producto of productos(); track producto.id) {
                  <article
                    class="flex flex-col rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
                  >
                    <div
                      class="relative flex h-36 items-center justify-center overflow-hidden rounded-xl bg-stone-50 text-stone-400"
                    >
                      @if (imagenDe(producto); as url) {
                        <img
                          [src]="url"
                          [alt]="'Foto de ' + producto.nombre"
                          class="h-full w-full object-cover"
                        />
                      } @else {
                        <app-icon name="package" class="h-12 w-12" />
                      }
                      @if (carrito.cantidadDe(producto.id) > 0) {
                        <span
                          class="absolute top-2 right-2 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-white"
                        >
                          En ticket:
                          @if (esPorPeso(producto.unidad_venta)) {
                            {{ formatearGramos(carrito.cantidadDe(producto.id)) }}
                          } @else {
                            {{ carrito.cantidadDe(producto.id) }}
                          }
                        </span>
                      }
                    </div>
                    <div class="mt-3 flex min-h-6 items-center gap-2">
                      @if (producto.categoria) {
                        <span
                          class="rounded-full bg-peach-100 px-2.5 py-0.5 text-xs font-bold text-peach-800"
                        >
                          {{ producto.categoria }}
                        </span>
                      }
                      @if (esPorPeso(producto.unidad_venta)) {
                        <span
                          class="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-800"
                        >
                          Por kg
                        </span>
                      }
                    </div>
                    <h2
                      class="mt-1.5 line-clamp-2 min-h-10 text-base leading-snug font-bold text-stone-800"
                    >
                      {{ producto.nombre }}
                    </h2>
                    <div class="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                      <p class="text-lg font-bold text-stone-800">
                        {{ producto.precio | moneda }}
                        @if (esPorPeso(producto.unidad_venta)) {
                          <span class="text-sm font-semibold text-stone-500"> / kg</span>
                        }
                      </p>
                      <button
                        type="button"
                        (click)="agregar(producto)"
                        [attr.aria-label]="
                          esPorPeso(producto.unidad_venta)
                            ? 'Elegir cantidad en gramos o kg de ' + producto.nombre
                            : 'Sumar ' + producto.nombre
                        "
                        class="flex h-11 items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5
                               text-sm font-bold text-stone-700 transition-colors hover:border-brand-600 hover:text-brand-700"
                      >
                        <app-icon name="plus" class="h-4 w-4" />
                        {{ esPorPeso(producto.unidad_venta) ? 'Elegir cantidad' : 'Sumar' }}
                      </button>
                    </div>
                  </article>
                }
              </div>

              @if (productos().length < totalProductos()) {
                <div class="mt-6 text-center">
                  <button
                    type="button"
                    (click)="verMas()"
                    [disabled]="cargandoMas()"
                    class="h-12 rounded-xl border border-stone-300 bg-white px-6 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
                  >
                    {{ cargandoMas() ? 'Cargando…' : 'Ver más productos' }}
                  </button>
                  <p class="mt-2 text-xs text-stone-500">
                    {{ productos().length }} de {{ totalProductos() }} (afilá la búsqueda para
                    encontrar más rápido)
                  </p>
                </div>
              }
            }
          </section>

          <aside
            class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:sticky lg:top-4 lg:col-span-2"
            aria-label="Ticket de venta"
          >
            <div class="flex items-start justify-between gap-3">
              <div>
                <h2 class="text-xl font-bold text-stone-800">Ticket de venta</h2>
                <p class="mt-0.5 text-sm text-stone-500">
                  {{ carrito.cantidadArticulos() }} artículo(s) anotado(s)
                </p>
              </div>
              @if (carrito.hayItems()) {
                <button
                  type="button"
                  (click)="confirmarBorrar.set(true)"
                  class="flex h-11 items-center gap-1.5 rounded-xl border border-danger-600/40 bg-white px-3.5
                         text-sm font-bold text-danger-700 transition-colors hover:bg-danger-50"
                >
                  <app-icon name="trash" class="h-4 w-4" />
                  Borrar todo
                </button>
              }
            </div>

            @if (!carrito.hayItems()) {
              <p class="mt-6 rounded-xl bg-stone-50 px-4 py-8 text-center text-sm text-stone-500">
                El ticket está vacío. Buscá un producto y sumalo con <strong>+ Sumar</strong> o con
                <strong>Enter</strong> en el buscador.
              </p>
            } @else {
              <ul class="mt-5 flex flex-col gap-4">
                @for (item of carrito.items(); track item.productoId) {
                  <li class="border-b border-stone-100 pb-4 last:border-0 last:pb-0">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p class="truncate font-bold text-stone-800">{{ item.nombre }}</p>
                        <p class="text-sm text-stone-500">
                          {{ item.precioUnitario | moneda }}
                          @if (esPorPeso(item.unidadVenta)) {
                            por kg
                          } @else {
                            cada uno
                          }
                        </p>
                        @if (esPorPeso(item.unidadVenta)) {
                          <p class="mt-1 text-sm font-semibold text-stone-700">
                            {{ formatearGramos(item.cantidad) }}
                            <span class="font-normal text-stone-500">
                              ({{ formatearKg(item.cantidad) }} ×
                              {{ item.precioUnitario | moneda }} / kg)
                            </span>
                          </p>
                        }
                      </div>
                      <p class="shrink-0 text-lg font-bold text-stone-800">
                        {{ subtotalLinea(item) | moneda }}
                      </p>
                    </div>
                    <div class="mt-2.5 flex items-center justify-between gap-2">
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          (click)="restarCantidad(item)"
                          [disabled]="!puedeRestar(item)"
                          [attr.aria-label]="
                            'Quitar ' +
                            (esPorPeso(item.unidadVenta) ? '100 g' : '1 unidad') +
                            ' de ' +
                            item.nombre
                          "
                          class="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700
                                 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <app-icon name="minus" class="h-4 w-4" />
                        </button>
                        <input
                          type="number"
                          inputmode="decimal"
                          [step]="esPorPeso(item.unidadVenta) ? 0.000001 : 0.001"
                          [min]="esPorPeso(item.unidadVenta) ? 0.000001 : 0.001"
                          [value]="
                            esPorPeso(item.unidadVenta)
                              ? gramosDesdeKg(item.cantidad)
                              : item.cantidad
                          "
                          (change)="alCambiarCantidad(item, $event)"
                          [attr.aria-label]="
                            'Cantidad de ' +
                            item.nombre +
                            ' en ' +
                            (esPorPeso(item.unidadVenta) ? 'gramos' : 'unidades')
                          "
                          class="h-11 w-24 rounded-xl border border-stone-300 bg-white px-2 text-center text-base font-semibold"
                        />
                        <span class="w-6 text-sm font-semibold text-stone-500" aria-hidden="true">
                          {{ esPorPeso(item.unidadVenta) ? 'g' : 'u.' }}
                        </span>
                        <button
                          type="button"
                          (click)="sumarCantidad(item)"
                          [attr.aria-label]="
                            'Agregar ' +
                            (esPorPeso(item.unidadVenta) ? '100 g' : '1 unidad') +
                            ' de ' +
                            item.nombre
                          "
                          class="flex h-11 w-11 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"
                        >
                          <app-icon name="plus" class="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        (click)="carrito.quitar(item.productoId)"
                        class="flex h-11 items-center gap-1.5 rounded-xl border border-danger-600/40 bg-white px-3
                               text-sm font-bold text-danger-700 transition-colors hover:bg-danger-50"
                      >
                        <app-icon name="trash" class="h-4 w-4" />
                        Quitar
                      </button>
                    </div>
                  </li>
                }
              </ul>

              <div class="mt-6 border-t border-stone-200 pt-4">
                <div class="flex items-end justify-between gap-3">
                  <span class="text-sm font-bold tracking-wide text-stone-600 uppercase"
                    >Total a cobrar</span
                  >
                  <span class="text-3xl font-bold text-stone-800">{{
                    carrito.total() | moneda
                  }}</span>
                </div>
                <p class="mt-1 text-xs text-stone-500">
                  Vista previa: el total oficial lo confirma el servidor al cobrar.
                </p>
                <button
                  type="button"
                  (click)="mostrarCobro.set(true)"
                  class="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                         text-lg font-bold text-white transition-opacity hover:opacity-90"
                >
                  <app-icon name="cash" class="h-6 w-6" />
                  COBRAR {{ carrito.total() | moneda }}
                </button>
              </div>
            }
          </aside>
        </div>

        @if (carrito.hayItems()) {
          <div
            class="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 p-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden"
          >
            <div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs font-bold tracking-wide text-stone-500 uppercase">
                  Total a cobrar
                </p>
                <p class="truncate text-xl font-bold text-stone-800">
                  {{ carrito.total() | moneda }}
                </p>
              </div>
              <button
                type="button"
                (click)="mostrarCobro.set(true)"
                class="flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand-600 px-5 text-base font-bold text-white transition-opacity hover:opacity-90"
              >
                <app-icon name="cash" class="h-5 w-5" />
                COBRAR
              </button>
            </div>
          </div>
        }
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
export class PosPage implements OnInit, AfterViewInit {
  private readonly productosService = inject(ProductosService);
  private readonly cajaService = inject(CajaService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly carrito = new Carrito();
  protected readonly esPorPeso = esPorPeso;
  protected readonly formatearGramos = formatearGramos;
  protected readonly formatearKg = formatearKg;
  protected readonly gramosDesdeKg = gramosDesdeKg;
  protected readonly subtotalLinea = subtotalLinea;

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

  protected readonly busqueda = new FormControl('', { nonNullable: true });

  private readonly buscadorInput = viewChild<ElementRef<HTMLInputElement>>('buscadorInput');
  private cajaSub?: Subscription;
  private grillaSub?: Subscription;

  constructor() {
    this.busqueda.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((texto) => {
        this.terminoBuscado.set(texto.trim());
        this.recargarGrilla();
      });
  }

  ngOnInit(): void {
    this.verificarCaja();
    this.cargarCategorias();
    this.recargarGrilla();
  }

  ngAfterViewInit(): void {
    this.buscadorInput()?.nativeElement.focus();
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
    // El back no expone las secciones: se derivan de los primeros 100 productos activos.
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

  protected elegirCategoria(categoria: string | null): void {
    this.categoriaActiva.set(categoria);
    this.recargarGrilla();
  }

  protected limpiarFiltros(): void {
    this.categoriaActiva.set(null);
    this.terminoBuscado.set('');
    this.busqueda.setValue('', { emitEvent: false });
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
    this.busqueda.setValue('');
    if (!esPorPeso(primero.unidad_venta)) {
      this.buscadorInput()?.nativeElement.focus();
    }
  }

  protected alConfirmarPeso(cantidadKg: number): void {
    const producto = this.productoPesando();
    if (!producto) return;
    this.carrito.agregar(producto, cantidadKg);
    this.productoPesando.set(null);
    this.buscadorInput()?.nativeElement.focus();
  }

  protected cancelarPeso(): void {
    this.productoPesando.set(null);
    this.buscadorInput()?.nativeElement.focus();
  }

  protected restarCantidad(item: ItemCarrito): void {
    if (!this.puedeRestar(item)) return;
    this.carrito.fijarCantidad(
      item.productoId,
      esPorPeso(item.unidadVenta) ? item.cantidad - 0.1 : item.cantidad - 1,
    );
  }

  protected sumarCantidad(item: ItemCarrito): void {
    this.carrito.fijarCantidad(
      item.productoId,
      esPorPeso(item.unidadVenta) ? item.cantidad + 0.1 : item.cantidad + 1,
    );
  }

  protected puedeRestar(item: ItemCarrito): boolean {
    return !esPorPeso(item.unidadVenta) || gramosDesdeKg(item.cantidad) > 100;
  }

  protected alCambiarCantidad(item: ItemCarrito, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const valor = Number.parseFloat(input.value);
    const porPeso = esPorPeso(item.unidadVenta);
    const gramosValidos =
      porPeso &&
      Number.isFinite(valor) &&
      Math.abs(valor * 1_000_000 - Math.round(valor * 1_000_000)) <= 1e-6;
    const valido = Number.isFinite(valor) && valor > 0 && (!porPeso || gramosValidos);
    if (valido) {
      this.carrito.fijarCantidad(item.productoId, porPeso ? kgDesdeGramos(valor) : valor);
    } else {
      // Entrada inválida: volver a la última cantidad válida.
      input.value = String(porPeso ? gramosDesdeKg(item.cantidad) : item.cantidad);
    }
  }

  protected borrarTodo(): void {
    this.confirmarBorrar.set(false);
    this.carrito.limpiar();
    this.toasts.info('Ticket vaciado.');
  }

  protected alTerminarCobro(): void {
    this.carrito.limpiar();
    this.mostrarCobro.set(false);
    this.buscadorInput()?.nativeElement.focus();
  }

  protected alQuedarseSinCaja(): void {
    this.mostrarCobro.set(false);
    this.cajaAbierta.set(false);
    this.aperturaCaja.set(null);
    this.toasts.error('No hay una caja abierta. Abrí la caja antes de vender.');
  }

  protected imagenDe(producto: Producto): string | null {
    return urlImagen(producto.imagen_url);
  }
}
