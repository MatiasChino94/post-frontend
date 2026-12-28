import { Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Observable, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { ToastService } from '../../core/toast.service';
import { urlImagen } from '../../core/api.config';
import { Producto, UnidadVenta } from '../../core/models';
import { ProductosService } from '../../services/productos.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AppIcon } from '../../shared/icons/app-icon';
import { FotoPicker } from './foto-picker';

/**
 * Popup "Modificar producto": datos + foto (cambiar/quitar) y,
 * como acción secundaria, baja/reactivación.
 * Emite `guardado` tras cada cambio exitoso (el padre refresca la lista)
 * y `cerrado` cuando hay que desmontarlo.
 */
@Component({
  selector: 'app-producto-dialog',
  imports: [ReactiveFormsModule, AppIcon, ConfirmDialog, FotoPicker],
  host: {
    '(document:keydown.escape)': 'alEscape()',
  },
  template: `
    <div
      class="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink-950/50 p-4"
      role="presentation"
      (click)="cancelar()"
    >
      <section
        class="w-full max-w-lg rounded-2xl border border-ink-800/60 bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Modificar producto"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold text-stone-800">Modificar producto</h2>
            <p class="mt-0.5 text-sm text-stone-500">
              Corregí el nombre, el precio o cualquier dato.
            </p>
          </div>
          <button
            type="button"
            (click)="cancelar()"
            aria-label="Cerrar"
            class="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50"
          >
            <app-icon name="x" class="h-5 w-5" />
          </button>
        </div>

        <form [formGroup]="form" (ngSubmit)="guardar()" novalidate class="mt-5">
          <div class="rounded-xl border border-stone-200 bg-stone-50 p-4">
            <p class="mb-3 text-sm font-semibold text-stone-800">Foto del producto</p>
            <app-foto-picker
              [imagenActual]="quitarFoto() ? null : imagenActual()"
              botonTexto="Cambiar foto"
              label="Cambiar foto del producto"
              (archivoCambiado)="alCambiarFoto($event)"
            />
            @if (producto().imagen_url && !fotoPendiente()) {
              <div class="mt-3">
                @if (quitarFoto()) {
                  <p class="text-xs font-medium text-danger-700">
                    La foto se va a quitar cuando guardes los cambios.
                  </p>
                  <button
                    type="button"
                    (click)="quitarFoto.set(false)"
                    class="mt-1 text-xs font-semibold text-brand-700 hover:underline"
                  >
                    Mejor dejar la foto como está
                  </button>
                } @else {
                  <button
                    type="button"
                    (click)="quitarFoto.set(true)"
                    class="text-xs font-semibold text-danger-700 hover:underline"
                  >
                    Quitar foto actual
                  </button>
                }
              </div>
            }
          </div>

          <label for="edit-nombre" class="mt-5 block text-sm font-semibold text-stone-800">
            Nombre del producto
          </label>
          <input
            id="edit-nombre"
            type="text"
            formControlName="nombre"
            maxlength="120"
            class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
          @if (form.controls.nombre.touched && form.controls.nombre.invalid) {
            <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeNombre() }}</p>
          }

          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="edit-categoria" class="block text-sm font-semibold text-stone-800"
                >Sección</label
              >
              <input
                id="edit-categoria"
                type="text"
                formControlName="categoria"
                maxlength="60"
                list="categorias-sugeridas-editar"
                placeholder="Ej. Almacén"
                class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
              />
              <datalist id="categorias-sugeridas-editar">
                @for (opcion of categoriasSugeridas(); track opcion) {
                  <option [value]="opcion"></option>
                }
              </datalist>
              @if (
                form.controls.categoria.touched && form.controls.categoria.hasError('maxlength')
              ) {
                <p class="mt-1 text-xs font-medium text-danger-600">
                  La sección tiene como máximo 60 caracteres.
                </p>
              }
            </div>
            <div>
              <label for="edit-codigo" class="block text-sm font-semibold text-stone-800">
                Código de barras (opcional)
              </label>
              <input
                id="edit-codigo"
                type="text"
                formControlName="codigo_barras"
                maxlength="60"
                class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
              />
              @if (
                form.controls.codigo_barras.touched &&
                form.controls.codigo_barras.hasError('maxlength')
              ) {
                <p class="mt-1 text-xs font-medium text-danger-600">
                  El código tiene como máximo 60 caracteres.
                </p>
              }
            </div>
          </div>

          <fieldset class="mt-4">
            <legend class="text-sm font-semibold text-stone-800">¿Cómo se vende?</legend>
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
            <p class="mt-1.5 text-xs text-stone-500">
              Cambiar la forma de venta no modifica las ventas ya registradas.
            </p>
          </fieldset>

          <label for="edit-precio" class="mt-4 block text-sm font-semibold text-stone-800">
            @if (form.controls.unidad_venta.value === 'kg') {
              Precio por kg ($)
            } @else {
              Precio ($)
            }
          </label>
          <input
            id="edit-precio"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            formControlName="precio"
            class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
          @if (form.controls.precio.touched && form.controls.precio.invalid) {
            <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajePrecio() }}</p>
          }

          @if (errorFormulario()) {
            <p
              class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
              role="alert"
            >
              {{ errorFormulario() }}
            </p>
          }

          <div class="mt-6 flex items-center justify-between gap-3 border-t border-stone-200 pt-5">
            <button
              type="button"
              (click)="cancelar()"
              [disabled]="enviando()"
              class="h-12 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              [disabled]="enviando() || form.invalid"
              class="flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 text-base font-bold text-white
                     transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <app-icon name="check" class="h-5 w-5" />
              {{ enviando() ? 'Guardando…' : 'Guardar cambios' }}
            </button>
          </div>
        </form>

        <div class="mt-6 rounded-xl border border-stone-200 p-4">
          <p class="text-sm font-semibold text-stone-800">
            {{ producto().activo ? '¿Ya no se vende?' : '¿Vuelve a estar en venta?' }}
          </p>
          <p class="mt-1 text-sm text-stone-500">
            @if (producto().activo) {
              Al darlo de baja deja de aparecer en el POS y en la lista (salvo que actives "Incluir
              inactivos").
            } @else {
              Este producto está dado de baja y no aparece en el POS.
            }
          </p>
          @if (producto().activo) {
            <button
              type="button"
              (click)="confirmarBaja.set(true)"
              [disabled]="enviando()"
              class="mt-3 flex h-11 items-center gap-2 rounded-xl border border-danger-600/40 bg-white px-4
                     text-sm font-semibold text-danger-700 transition-colors hover:bg-danger-50 disabled:opacity-50"
            >
              <app-icon name="trash" class="h-5 w-5" />
              Dar de baja
            </button>
          } @else {
            <button
              type="button"
              (click)="reactivar()"
              [disabled]="enviando()"
              class="mt-3 flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white
                     transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              <app-icon name="check" class="h-5 w-5" />
              Reactivar producto
            </button>
          }
        </div>
      </section>
    </div>

    @if (confirmarBaja()) {
      <app-confirm-dialog
        title="Dar de baja el producto"
        [message]="
          '«' +
          producto().nombre +
          '» va a dejar de aparecer en el POS y en la lista. Podés reactivarlo cuando quieras.'
        "
        confirmLabel="Sí, dar de baja"
        cancelLabel="Cancelar"
        [dangerous]="true"
        (confirmed)="darDeBaja()"
        (cancelled)="confirmarBaja.set(false)"
      />
    }
  `,
})
export class ProductoDialog implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly productosService = inject(ProductosService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly producto = input.required<Producto>();
  readonly categoriasSugeridas = input<readonly string[]>([]);

  readonly guardado = output<void>();
  readonly cerrado = output<void>();

  protected readonly enviando = signal(false);
  protected readonly errorFormulario = signal<string | null>(null);
  protected readonly confirmarBaja = signal(false);
  protected readonly fotoPendiente = signal<File | null>(null);
  protected readonly quitarFoto = signal(false);

  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    categoria: ['', [Validators.maxLength(60)]],
    unidad_venta: this.fb.control<UnidadVenta>('unidad'),
    codigo_barras: ['', [Validators.maxLength(60)]],
    precio: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
  });

  ngOnInit(): void {
    const producto = this.producto();
    this.form.patchValue({
      nombre: producto.nombre,
      categoria: producto.categoria ?? '',
      unidad_venta: producto.unidad_venta === 'kg' ? 'kg' : 'unidad',
      codigo_barras: producto.codigo_barras ?? '',
      precio: producto.precio,
    });
  }

  protected imagenActual(): string | null {
    return urlImagen(this.producto().imagen_url);
  }

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.errorFormulario.set(null);
    const valor = this.form.getRawValue();
    const id = this.producto().id;
    this.productosService
      .actualizar(id, {
        nombre: valor.nombre.trim(),
        precio: valor.precio ?? 0,
        unidad_venta: valor.unidad_venta,
        codigo_barras: valor.codigo_barras.trim() || null,
        categoria: valor.categoria.trim() || null,
      })
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => this.aplicarFoto(id),
        error: (err: unknown) => this.errorFormulario.set(mensajeErrorHttp(err)),
      });
  }

  private aplicarFoto(id: number): void {
    const foto = this.fotoPendiente();
    const quitar = this.quitarFoto();
    if (!foto && !(quitar && this.producto().imagen_url)) {
      this.toasts.exito('Producto actualizado correctamente.');
      this.guardado.emit();
      this.cerrado.emit();
      return;
    }

    this.enviando.set(true);
    const operacion$: Observable<unknown> = foto
      ? this.productosService.subirFoto(id, foto)
      : this.productosService.eliminarFoto(id);
    operacion$
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toasts.exito('Producto actualizado correctamente.');
          this.guardado.emit();
          this.cerrado.emit();
        },
        error: (err: unknown) => {
          // Los datos ya se guardaron: refrescar la lista pero dejar el popup abierto para reintentar la foto.
          this.errorFormulario.set(
            `Los datos se guardaron, pero la foto no se pudo actualizar: ${mensajeErrorHttp(err)}`,
          );
          this.guardado.emit();
        },
      });
  }

  protected darDeBaja(): void {
    this.confirmarBaja.set(false);
    this.enviando.set(true);
    this.errorFormulario.set(null);
    this.productosService
      .eliminar(this.producto().id)
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toasts.exito('Producto dado de baja.');
          this.guardado.emit();
          this.cerrado.emit();
        },
        error: (err: unknown) => this.errorFormulario.set(mensajeErrorHttp(err)),
      });
  }

  protected reactivar(): void {
    this.enviando.set(true);
    this.errorFormulario.set(null);
    this.productosService
      .actualizarActivo(this.producto().id, true)
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toasts.exito('Producto reactivado.');
          this.guardado.emit();
          this.cerrado.emit();
        },
        error: (err: unknown) => this.errorFormulario.set(mensajeErrorHttp(err)),
      });
  }

  protected alCambiarFoto(archivo: File | null): void {
    this.fotoPendiente.set(archivo);
    if (archivo) this.quitarFoto.set(false);
  }

  protected cancelar(): void {
    if (!this.enviando()) this.cerrado.emit();
  }

  protected alEscape(): void {
    if (!this.confirmarBaja()) this.cancelar();
  }

  protected mensajeNombre(): string {
    const control = this.form.controls.nombre;
    if (control.hasError('required')) return 'El nombre es obligatorio.';
    if (control.hasError('maxlength')) return 'El nombre tiene como máximo 120 caracteres.';
    return '';
  }

  protected mensajePrecio(): string {
    const control = this.form.controls.precio;
    if (control.hasError('required')) return 'El precio es obligatorio.';
    if (control.hasError('min')) return 'El precio no puede ser negativo.';
    return '';
  }
}
