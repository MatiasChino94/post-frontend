import { Component, DestroyRef, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { urlImagen } from '../../core/api.config';
import { Producto } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { Paginador } from '../../shared/paginador';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { esPorPeso } from '../../shared/unidad-venta';

/** Columna derecha de Productos: buscador con debounce, filtro de baja, listado y paginación. */
@Component({
  selector: 'app-productos-lista',
  imports: [ReactiveFormsModule, AppIcon, MonedaPipe, Paginador],
  host: { class: 'block lg:col-span-3' },
  template: `
    <section aria-label="Cambiar precios">
      <div class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
        <h2 class="text-xl font-bold text-stone-800">Cambiar precios</h2>
        <p class="mt-1 text-sm text-stone-500">
          {{ total() }} producto(s) cargado(s) en el almacén
        </p>

        <div class="relative mt-4">
          <span
            class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400"
          >
            <app-icon name="search" class="h-5 w-5" />
          </span>
          <input
            id="buscar-producto"
            type="search"
            [formControl]="busqueda"
            placeholder="Escribí el nombre del producto (ej. yerba, pan, leche)…"
            aria-label="Buscar producto por nombre"
            class="h-12 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-10 text-base"
          />
        </div>

        <label
          class="mt-4 flex cursor-pointer items-center gap-2 text-sm font-medium text-stone-700"
        >
          <input
            id="incluir-inactivos"
            type="checkbox"
            [checked]="incluirInactivos()"
            (change)="alCambiarInactivos($event)"
            class="h-5 w-5 rounded border-stone-300 accent-brand-600"
          />
          Incluir productos dados de baja
        </label>
      </div>

      @if (errorCarga()) {
        <div class="mt-4 rounded-2xl border border-danger-600/30 bg-white p-6" role="alert">
          <p class="font-semibold text-danger-700">No se pudo cargar la lista de productos.</p>
          <p class="mt-1 text-sm text-stone-500">{{ errorCarga() }}</p>
          <button
            type="button"
            (click)="reintentar.emit()"
            class="mt-4 h-11 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:opacity-90"
          >
            Reintentar
          </button>
        </div>
      } @else if (cargando()) {
        <div
          class="mt-4 animate-pulse rounded-2xl border border-stone-200 bg-white p-6"
          aria-label="Cargando productos"
        >
          <div class="flex flex-col gap-3">
            <div class="h-20 rounded-xl bg-stone-100"></div>
            <div class="h-20 rounded-xl bg-stone-100"></div>
            <div class="h-20 rounded-xl bg-stone-100"></div>
          </div>
        </div>
      } @else if (productos().length === 0) {
        <div class="mt-4 rounded-2xl border border-stone-200 bg-white p-8 text-center">
          @if (terminoBuscado()) {
            <p class="font-semibold text-stone-800">
              Sin resultados para «{{ terminoBuscado() }}».
            </p>
            <p class="mt-1 text-sm text-stone-500">
              Probá con otro nombre o limpiá la búsqueda.
            </p>
            <button
              type="button"
              (click)="limpiarBusqueda()"
              class="mt-4 h-11 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Limpiar búsqueda
            </button>
          } @else {
            <p class="font-semibold text-stone-800">Todavía no hay productos cargados.</p>
            <p class="mt-1 text-sm text-stone-500">
              Completá el formulario de la izquierda para agregar el primero.
            </p>
          }
        </div>
      } @else {
        <ul class="mt-4 flex flex-col gap-3">
          @for (producto of productos(); track producto.id) {
            <li
              class="flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
              [class.opacity-60]="!producto.activo"
            >
              <div
                class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl
                       border border-stone-200 bg-stone-50 text-stone-400"
              >
                @if (imagenDe(producto); as url) {
                  <img
                    [src]="url"
                    [alt]="'Foto de ' + producto.nombre"
                    class="h-full w-full object-cover"
                  />
                } @else {
                  <app-icon name="package" class="h-8 w-8" />
                }
              </div>

              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  @if (producto.categoria) {
                    <span
                      class="rounded-full bg-peach-100 px-2.5 py-0.5 text-xs font-bold text-peach-800"
                    >
                      {{ producto.categoria }}
                    </span>
                  }
                  @if (!producto.activo) {
                    <span
                      class="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-600"
                    >
                      Inactivo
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
                <p class="mt-1 truncate text-base font-bold text-stone-800">
                  {{ producto.nombre }}
                </p>
                @if (producto.codigo_barras) {
                  <p class="text-xs text-stone-500">Cód. {{ producto.codigo_barras }}</p>
                }
              </div>

              <p class="shrink-0 text-lg font-bold text-stone-800">
                {{ producto.precio | moneda }}
                @if (esPorPeso(producto.unidad_venta)) {
                  <span class="text-sm font-semibold text-stone-500"> / kg</span>
                }
              </p>

              <button
                type="button"
                (click)="editar.emit(producto)"
                class="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-ink-800 px-4 text-sm font-bold
                       text-white transition-opacity hover:opacity-90"
              >
                <app-icon name="pencil" class="h-4 w-4" />
                Modificar
              </button>
            </li>
          }
        </ul>

        <div class="mt-5">
          <app-paginador
            [pagina]="pagina()"
            [totalPaginas]="totalPaginas()"
            [deshabilitado]="cargando()"
            ariaLabel="Paginación de productos"
            (paginaCambiada)="paginaCambiada.emit($event)"
          />
        </div>
      }
    </section>
  `,
})
export class ProductosLista {
  private readonly destroyRef = inject(DestroyRef);

  readonly productos = input.required<readonly Producto[]>();
  readonly total = input.required<number>();
  readonly pagina = input.required<number>();
  readonly totalPaginas = input.required<number>();
  readonly cargando = input.required<boolean>();
  readonly errorCarga = input<string | null>(null);
  readonly terminoBuscado = input.required<string>();
  readonly incluirInactivos = input.required<boolean>();

  readonly terminoCambiado = output<string>();
  readonly incluirInactivosCambiado = output<boolean>();
  readonly paginaCambiada = output<number>();
  readonly reintentar = output<void>();
  readonly editar = output<Producto>();

  protected readonly esPorPeso = esPorPeso;
  protected readonly busqueda = new FormControl('', { nonNullable: true });

  constructor() {
    this.busqueda.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((texto) => this.terminoCambiado.emit(texto.trim()));
  }

  protected alCambiarInactivos(evento: Event): void {
    this.incluirInactivosCambiado.emit((evento.target as HTMLInputElement).checked);
  }

  protected limpiarBusqueda(): void {
    this.busqueda.setValue('');
  }

  protected imagenDe(producto: Producto): string | null {
    return urlImagen(producto.imagen_url);
  }
}
