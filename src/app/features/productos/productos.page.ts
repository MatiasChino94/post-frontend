import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Subscription, debounceTime, distinctUntilChanged, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { urlImagen } from '../../core/api.config';
import { Producto, UnidadVenta } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ProductosService } from '../../services/productos.service';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { esPorPeso } from '../../shared/unidad-venta';
import { FotoPicker } from './foto-picker';
import { ProductoDialog } from './producto-dialog';

const LIMITE = 50;
const CATEGORIAS_SUGERIDAS: readonly string[] = [
  'Almacén',
  'Fiambres',
  'Panadería',
  'Carnicería',
  'Bebidas',
  'Limpieza',
  'Verdulería',
  'Perfumería',
  'Mascotas',
  'Otros',
];

/**
 * Productos y precios: alta en panel izquierdo y lista buscable a la derecha
 * (según `docs/referencias/lista_de_productos_y_precios.JPG`).
 * La presentación ("200 g", "1 kg") va en el nombre; `unidad_venta`
 * define si el precio es por unidad o por kilogramo (venta por peso).
 */
@Component({
  selector: 'app-productos-page',
  imports: [ReactiveFormsModule, AppIcon, MonedaPipe, FotoPicker, ProductoDialog],
  template: `
    <div class="mx-auto w-full max-w-6xl">
      <h1 class="text-2xl font-bold text-stone-800">Productos y Precios</h1>
      <p class="mt-1 text-sm text-stone-500">Agregar nuevos o cambiar precios del almacén.</p>

      <div class="mt-6 grid items-start gap-6 lg:grid-cols-5">
        <section
          class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-2"
          aria-label="Agregar producto nuevo"
        >
          <h2 class="text-xl font-bold text-stone-800">Agregar producto nuevo</h2>
          <p class="mt-1 text-sm text-stone-500">Completá estos datos para sumarlo a la caja.</p>

          <form [formGroup]="formAlta" (ngSubmit)="crear()" novalidate class="mt-6">
            <label for="prod-nombre" class="text-sm font-semibold text-stone-800">
              1. Nombre del producto
            </label>
            <input
              id="prod-nombre"
              type="text"
              formControlName="nombre"
              maxlength="120"
              placeholder="Ej. Aceite de Girasol 900 ml"
              class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
            @if (formAlta.controls.nombre.touched && formAlta.controls.nombre.invalid) {
              <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeNombre() }}</p>
            }

            <label for="prod-categoria" class="mt-5 block text-sm font-semibold text-stone-800">
              2. Sección del almacén <span class="font-normal text-stone-500">(opcional)</span>
            </label>
            <input
              id="prod-categoria"
              type="text"
              formControlName="categoria"
              maxlength="60"
              list="categorias-sugeridas-alta"
              placeholder="Ej. Almacén"
              class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
            <datalist id="categorias-sugeridas-alta">
              @for (opcion of categoriasSugeridas; track opcion) {
                <option [value]="opcion"></option>
              }
            </datalist>
            @if (
              formAlta.controls.categoria.touched &&
              formAlta.controls.categoria.hasError('maxlength')
            ) {
              <p class="mt-1 text-xs font-medium text-danger-600">
                La sección tiene como máximo 60 caracteres.
              </p>
            }

            <fieldset class="mt-5">
              <legend class="text-sm font-semibold text-stone-800">3. ¿Cómo se vende?</legend>
              <div class="mt-1.5 grid grid-cols-2 gap-3">
                <label class="cursor-pointer">
                  <input
                    type="radio"
                    formControlName="unidad_venta"
                    value="unidad"
                    class="peer sr-only"
                  />
                  <span
                    class="flex h-12 items-center justify-center rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition-colors peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-800 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600"
                  >
                    Por unidad
                  </span>
                </label>
                <label class="cursor-pointer">
                  <input
                    type="radio"
                    formControlName="unidad_venta"
                    value="kg"
                    class="peer sr-only"
                  />
                  <span
                    class="flex h-12 items-center justify-center rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition-colors peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-800 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600"
                  >
                    Por kilogramo (kg)
                  </span>
                </label>
              </div>
            </fieldset>

            <div class="mt-5 grid grid-cols-2 gap-4">
              <div>
                <label for="prod-codigo" class="block text-sm font-semibold text-stone-800">
                  4. Código de barras <span class="font-normal text-stone-500">(opcional)</span>
                </label>
                <input
                  id="prod-codigo"
                  type="text"
                  formControlName="codigo_barras"
                  maxlength="60"
                  placeholder="Sin código"
                  class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
                />
                @if (
                  formAlta.controls.codigo_barras.touched &&
                  formAlta.controls.codigo_barras.hasError('maxlength')
                ) {
                  <p class="mt-1 text-xs font-medium text-danger-600">
                    El código tiene como máximo 60 caracteres.
                  </p>
                }
              </div>
              <div>
                <label for="prod-precio" class="block text-sm font-semibold text-stone-800">
                  @if (formAlta.controls.unidad_venta.value === 'kg') {
                    5. Precio por kg ($)
                  } @else {
                    5. Precio ($)
                  }
                </label>
                <input
                  id="prod-precio"
                  type="number"
                  inputmode="decimal"
                  min="0"
                  step="0.01"
                  formControlName="precio"
                  placeholder="0,00"
                  class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
                />
                @if (formAlta.controls.precio.touched && formAlta.controls.precio.invalid) {
                  <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajePrecioAlta() }}</p>
                }
              </div>
            </div>

            <span class="mt-5 block text-sm font-semibold text-stone-800" id="prod-foto-label">
              6. Foto del producto <span class="font-normal text-stone-500">(opcional)</span>
            </span>
            <div class="mt-1.5" aria-labelledby="prod-foto-label">
              <app-foto-picker
                [reiniciar]="reiniciarFotoAlta()"
                botonTexto="Elegir foto"
                label="Foto del producto nuevo"
                (archivoCambiado)="fotoAlta.set($event)"
              />
            </div>

            @if (errorAlta()) {
              <p
                class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
                role="alert"
              >
                {{ errorAlta() }}
              </p>
            }

            <button
              type="submit"
              [disabled]="enviandoAlta() || formAlta.invalid"
              class="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                     text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <app-icon name="plus" class="h-5 w-5" />
              {{ enviandoAlta() ? 'Guardando…' : 'Guardar producto nuevo' }}
            </button>
          </form>
        </section>

        <section class="lg:col-span-3" aria-label="Cambiar precios">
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
                (click)="cargar()"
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
                    (click)="abrirEdicion(producto)"
                    class="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-ink-800 px-4 text-sm font-bold
                           text-white transition-opacity hover:opacity-90"
                  >
                    <app-icon name="pencil" class="h-4 w-4" />
                    Modificar
                  </button>
                </li>
              }
            </ul>

            <div class="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                (click)="cargarPagina(pagina() - 1)"
                [disabled]="pagina() <= 1"
                class="h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                Anterior
              </button>
              <span class="text-sm font-medium text-stone-600">
                Página {{ pagina() }} de {{ totalPaginas() }}
              </span>
              <button
                type="button"
                (click)="cargarPagina(pagina() + 1)"
                [disabled]="pagina() >= totalPaginas()"
                class="h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
              >
                Siguiente
              </button>
            </div>
          }
        </section>
      </div>
    </div>

    @if (productoEnEdicion(); as producto) {
      <app-producto-dialog
        [producto]="producto"
        [categoriasSugeridas]="categoriasSugeridas"
        (guardado)="cargar()"
        (cerrado)="productoEnEdicion.set(null)"
      />
    }
  `,
})
export class ProductosPage implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly productosService = inject(ProductosService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categoriasSugeridas = CATEGORIAS_SUGERIDAS;
  protected readonly esPorPeso = esPorPeso;

  protected readonly productos = signal<readonly Producto[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(1);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly terminoBuscado = signal('');
  protected readonly incluirInactivos = signal(false);

  protected readonly enviandoAlta = signal(false);
  protected readonly errorAlta = signal<string | null>(null);
  protected readonly fotoAlta = signal<File | null>(null);
  protected readonly reiniciarFotoAlta = signal(0);

  protected readonly productoEnEdicion = signal<Producto | null>(null);
  private listaSub?: Subscription;

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  protected readonly busqueda = new FormControl('', { nonNullable: true });

  protected readonly formAlta = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    categoria: ['', [Validators.maxLength(60)]],
    unidad_venta: this.fb.control<UnidadVenta>('unidad'),
    codigo_barras: ['', [Validators.maxLength(60)]],
    precio: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
  });

  constructor() {
    this.busqueda.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((texto) => {
        this.terminoBuscado.set(texto.trim());
        this.pagina.set(1);
        this.cargar();
      });
  }

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargarPagina(this.pagina());
  }

  protected cargarPagina(pagina: number): void {
    this.listaSub?.unsubscribe();
    const destino = Math.min(Math.max(1, pagina), Math.max(1, this.totalPaginas()));
    this.pagina.set(destino);
    this.cargando.set(true);
    this.errorCarga.set(null);
    const parametros = {
      pagina: destino,
      limite: LIMITE,
      ...(this.terminoBuscado() ? { q: this.terminoBuscado() } : {}),
      ...(this.incluirInactivos() ? { incluir_inactivos: true } : {}),
    };
    this.listaSub = this.productosService
      .listar(parametros)
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.productos.set(respuesta.productos);
          this.total.set(respuesta.total);
          this.pagina.set(respuesta.pagina);
          // Página que quedó vacía (ej. baja del último item): retroceder.
          if (respuesta.productos.length === 0 && respuesta.total > 0) {
            const ultima = Math.ceil(respuesta.total / LIMITE);
            if (respuesta.pagina > ultima) this.cargarPagina(ultima);
          }
        },
        error: (err: unknown) => this.errorCarga.set(mensajeErrorHttp(err)),
      });
  }

  protected crear(): void {
    if (this.formAlta.invalid) {
      this.formAlta.markAllAsTouched();
      return;
    }
    this.enviandoAlta.set(true);
    this.errorAlta.set(null);
    const valor = this.formAlta.getRawValue();
    this.productosService
      .crear({
        nombre: valor.nombre.trim(),
        precio: valor.precio ?? 0,
        unidad_venta: valor.unidad_venta,
        codigo_barras: valor.codigo_barras.trim() || null,
        categoria: valor.categoria.trim() || null,
      })
      .pipe(
        finalize(() => this.enviandoAlta.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (productoCreado) => this.subirFotoSiHay(productoCreado),
        error: (err: unknown) => this.errorAlta.set(mensajeErrorHttp(err)),
      });
  }

  private subirFotoSiHay(productoCreado: Producto): void {
    const foto = this.fotoAlta();
    const limpiarYRecargar = () => {
      this.formAlta.reset();
      this.fotoAlta.set(null);
      this.reiniciarFotoAlta.update((v) => v + 1);
      this.pagina.set(1);
      this.cargarPagina(1);
    };

    if (!foto) {
      this.toasts.exito('Producto agregado correctamente.');
      limpiarYRecargar();
      return;
    }

    this.enviandoAlta.set(true);
    this.productosService
      .subirFoto(productoCreado.id, foto)
      .pipe(
        finalize(() => this.enviandoAlta.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toasts.exito('Producto agregado correctamente.');
          limpiarYRecargar();
        },
        error: (err: unknown) => {
          this.toasts.error(
            `El producto se creó, pero la foto no se pudo subir: ${mensajeErrorHttp(err)}`,
          );
          limpiarYRecargar();
        },
      });
  }

  protected abrirEdicion(producto: Producto): void {
    this.productoEnEdicion.set(producto);
  }

  protected alCambiarInactivos(evento: Event): void {
    this.incluirInactivos.set((evento.target as HTMLInputElement).checked);
    this.pagina.set(1);
    this.cargarPagina(1);
  }

  protected limpiarBusqueda(): void {
    this.busqueda.setValue('');
  }

  protected imagenDe(producto: Producto): string | null {
    return urlImagen(producto.imagen_url);
  }

  protected mensajeNombre(): string {
    const control = this.formAlta.controls.nombre;
    if (control.hasError('required')) return 'El nombre es obligatorio.';
    if (control.hasError('maxlength')) return 'El nombre tiene como máximo 120 caracteres.';
    return '';
  }

  protected mensajePrecioAlta(): string {
    const control = this.formAlta.controls.precio;
    if (control.hasError('required')) return 'El precio es obligatorio.';
    if (control.hasError('min')) return 'El precio no puede ser negativo.';
    return '';
  }
}
