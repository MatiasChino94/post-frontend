import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { urlImagen } from '../../core/api.config';
import { Producto } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { esPorPeso, formatearGramos } from '../../shared/unidad-venta';

/**
 * Columna izquierda del POS: buscador con foco automático, chips de secciones
 * y grilla de tarjetas de productos con paginación "Ver más".
 */
@Component({
  selector: 'app-pos-catalogo',
  imports: [ReactiveFormsModule, RouterLink, AppIcon, MonedaPipe],
  host: { class: 'block lg:col-span-3' },
  template: `
    <section aria-label="Buscar y agregar productos">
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
          (keydown.enter)="enterBuscador.emit()"
          placeholder="Buscar producto (ej. yerba, pan, leche)… Enter agrega el primero"
          aria-label="Buscar producto por nombre"
          class="h-13 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-10 text-base shadow-sm"
        />
      </div>

      @if (categorias().length > 0) {
        <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar por sección">
          <button
            type="button"
            (click)="categoriaElegida.emit(null)"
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
              (click)="categoriaElegida.emit(categoria)"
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
            (click)="reintentar.emit()"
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
            <div class="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white"></div>
          }
        </div>
      } @else if (productos().length === 0) {
        <div class="mt-5 rounded-2xl border border-stone-200 bg-white p-8 text-center">
          @if (terminoBuscado() || categoriaActiva()) {
            <p class="font-semibold text-stone-800">Sin productos para mostrar con ese filtro.</p>
            <p class="mt-1 text-sm text-stone-500">
              Probá con otro nombre o limpiá los filtros.
            </p>
            <button
              type="button"
              (click)="alLimpiarFiltros()"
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
                @if (cantidadEnTicket(producto.id) > 0) {
                  <span
                    class="absolute top-2 right-2 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-white"
                  >
                    En ticket:
                    @if (esPorPeso(producto.unidad_venta)) {
                      {{ formatearGramos(cantidadEnTicket(producto.id)) }}
                    } @else {
                      {{ cantidadEnTicket(producto.id) }}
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
                  (click)="productoAgregado.emit(producto)"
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
              (click)="verMas.emit()"
              [disabled]="cargandoMas()"
              class="h-12 rounded-xl border border-stone-300 bg-white px-6 text-sm font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              {{ cargandoMas() ? 'Cargando…' : 'Ver más productos' }}
            </button>
            <p class="mt-2 text-xs text-stone-500">
              {{ productos().length }} de {{ totalProductos() }} (afilá la búsqueda para encontrar
              más rápido)
            </p>
          </div>
        }
      }
    </section>
  `,
})
export class PosCatalogo implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);

  readonly productos = input.required<readonly Producto[]>();
  readonly totalProductos = input.required<number>();
  readonly cargandoProductos = input.required<boolean>();
  readonly cargandoMas = input.required<boolean>();
  readonly errorProductos = input<string | null>(null);
  readonly categorias = input.required<readonly string[]>();
  readonly categoriaActiva = input<string | null>(null);
  readonly terminoBuscado = input.required<string>();
  readonly cantidadesEnTicket = input.required<ReadonlyMap<number, number>>();

  readonly terminoCambiado = output<string>();
  readonly categoriaElegida = output<string | null>();
  readonly filtrosLimpiados = output<void>();
  readonly productoAgregado = output<Producto>();
  readonly enterBuscador = output<void>();
  readonly verMas = output<void>();
  readonly reintentar = output<void>();

  protected readonly esPorPeso = esPorPeso;
  protected readonly formatearGramos = formatearGramos;
  protected readonly busqueda = new FormControl('', { nonNullable: true });

  private readonly buscadorInput = viewChild<ElementRef<HTMLInputElement>>('buscadorInput');

  constructor() {
    this.busqueda.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((texto) => this.terminoCambiado.emit(texto.trim()));
  }

  ngAfterViewInit(): void {
    this.enfocarBuscador();
  }

  enfocarBuscador(): void {
    this.buscadorInput()?.nativeElement.focus();
  }

  limpiarBuscador(emitirEvento = true): void {
    this.busqueda.setValue('', { emitEvent: emitirEvento });
  }

  protected alLimpiarFiltros(): void {
    this.limpiarBuscador(false);
    this.filtrosLimpiados.emit();
  }

  protected cantidadEnTicket(productoId: number): number {
    return this.cantidadesEnTicket().get(productoId) ?? 0;
  }

  protected imagenDe(producto: Producto): string | null {
    return urlImagen(producto.imagen_url);
  }
}
