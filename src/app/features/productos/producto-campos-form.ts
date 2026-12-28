import { Component, input } from '@angular/core';
import {
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ProductoDto, UnidadVenta } from '../../core/models';

export interface ProductoControles {
  nombre: FormControl<string>;
  categoria: FormControl<string>;
  unidad_venta: FormControl<UnidadVenta>;
  codigo_barras: FormControl<string>;
  precio: FormControl<number | null>;
}

export type ProductoForm = FormGroup<ProductoControles>;

export function crearProductoForm(fb: NonNullableFormBuilder): ProductoForm {
  return fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    categoria: ['', [Validators.maxLength(60)]],
    unidad_venta: fb.control<UnidadVenta>('unidad'),
    codigo_barras: ['', [Validators.maxLength(60)]],
    precio: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
  });
}

export function dtoDesdeProductoForm(form: ProductoForm): ProductoDto {
  const valor = form.getRawValue();
  return {
    nombre: valor.nombre.trim(),
    precio: valor.precio ?? 0,
    unidad_venta: valor.unidad_venta,
    codigo_barras: valor.codigo_barras.trim() || null,
    categoria: valor.categoria.trim() || null,
  };
}

/**
 * Campos editables de un producto reutilizados entre el panel de alta (`idPrefix="prod"`)
 * y el diálogo de modificación (`idPrefix="edit"`).
 */
@Component({
  selector: 'app-producto-campos-form',
  imports: [ReactiveFormsModule],
  template: `
    <div [formGroup]="form()">
      <label [for]="idPrefix() + '-nombre'" class="block text-sm font-semibold text-stone-800">
        {{ numerado() ? '1. Nombre del producto' : 'Nombre del producto' }}
      </label>
      <input
        [id]="idPrefix() + '-nombre'"
        type="text"
        formControlName="nombre"
        maxlength="120"
        [attr.placeholder]="numerado() ? 'Ej. Aceite de Girasol 900 ml' : null"
        class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
      />
      @if (form().controls.nombre.touched && form().controls.nombre.invalid) {
        <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeNombre() }}</p>
      }

      <div [class]="numerado() ? 'mt-5' : 'mt-4 grid gap-4 sm:grid-cols-2'">
        <div>
          <label
            [for]="idPrefix() + '-categoria'"
            class="block text-sm font-semibold text-stone-800"
          >
            @if (numerado()) {
              2. Sección del almacén <span class="font-normal text-stone-500">(opcional)</span>
            } @else {
              Sección
            }
          </label>
          <input
            [id]="idPrefix() + '-categoria'"
            type="text"
            formControlName="categoria"
            maxlength="60"
            [attr.list]="'categorias-sugeridas-' + idPrefix()"
            placeholder="Ej. Almacén"
            class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
          <datalist [id]="'categorias-sugeridas-' + idPrefix()">
            @for (opcion of categoriasSugeridas(); track opcion) {
              <option [value]="opcion"></option>
            }
          </datalist>
          @if (
            form().controls.categoria.touched && form().controls.categoria.hasError('maxlength')
          ) {
            <p class="mt-1 text-xs font-medium text-danger-600">
              La sección tiene como máximo 60 caracteres.
            </p>
          }
        </div>

        @if (!numerado()) {
          <div>
            <label
              [for]="idPrefix() + '-codigo'"
              class="block text-sm font-semibold text-stone-800"
            >
              Código de barras (opcional)
            </label>
            <input
              [id]="idPrefix() + '-codigo'"
              type="text"
              formControlName="codigo_barras"
              maxlength="60"
              class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
            @if (
              form().controls.codigo_barras.touched &&
              form().controls.codigo_barras.hasError('maxlength')
            ) {
              <p class="mt-1 text-xs font-medium text-danger-600">
                El código tiene como máximo 60 caracteres.
              </p>
            }
          </div>
        }
      </div>

      <fieldset [class]="numerado() ? 'mt-5' : 'mt-4'">
        <legend class="text-sm font-semibold text-stone-800">
          {{ numerado() ? '3. ¿Cómo se vende?' : '¿Cómo se vende?' }}
        </legend>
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
            <input type="radio" formControlName="unidad_venta" value="kg" class="peer sr-only" />
            <span
              class="flex h-12 items-center justify-center rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition-colors peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-checked:text-brand-800 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600"
            >
              Por kilogramo (kg)
            </span>
          </label>
        </div>
        @if (!numerado()) {
          <p class="mt-1.5 text-xs text-stone-500">
            Cambiar la forma de venta no modifica las ventas ya registradas.
          </p>
        }
      </fieldset>

      @if (numerado()) {
        <div class="mt-5 grid grid-cols-2 gap-4">
          <div>
            <label
              [for]="idPrefix() + '-codigo'"
              class="block text-sm font-semibold text-stone-800"
            >
              4. Código de barras <span class="font-normal text-stone-500">(opcional)</span>
            </label>
            <input
              [id]="idPrefix() + '-codigo'"
              type="text"
              formControlName="codigo_barras"
              maxlength="60"
              placeholder="Sin código"
              class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
            @if (
              form().controls.codigo_barras.touched &&
              form().controls.codigo_barras.hasError('maxlength')
            ) {
              <p class="mt-1 text-xs font-medium text-danger-600">
                El código tiene como máximo 60 caracteres.
              </p>
            }
          </div>
          <div>
            <label
              [for]="idPrefix() + '-precio'"
              class="block text-sm font-semibold text-stone-800"
            >
              {{
                form().controls.unidad_venta.value === 'kg'
                  ? '5. Precio por kg ($)'
                  : '5. Precio ($)'
              }}
            </label>
            <input
              [id]="idPrefix() + '-precio'"
              type="number"
              inputmode="decimal"
              min="0"
              step="0.01"
              formControlName="precio"
              placeholder="0,00"
              class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
            @if (form().controls.precio.touched && form().controls.precio.invalid) {
              <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajePrecio() }}</p>
            }
          </div>
        </div>
      } @else {
        <label
          [for]="idPrefix() + '-precio'"
          class="mt-4 block text-sm font-semibold text-stone-800"
        >
          {{ form().controls.unidad_venta.value === 'kg' ? 'Precio por kg ($)' : 'Precio ($)' }}
        </label>
        <input
          [id]="idPrefix() + '-precio'"
          type="number"
          inputmode="decimal"
          min="0"
          step="0.01"
          formControlName="precio"
          class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
        />
        @if (form().controls.precio.touched && form().controls.precio.invalid) {
          <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajePrecio() }}</p>
        }
      }
    </div>
  `,
})
export class ProductoCamposForm {
  readonly form = input.required<ProductoForm>();
  readonly idPrefix = input.required<'prod' | 'edit'>();
  readonly categoriasSugeridas = input<readonly string[]>([]);
  readonly numerado = input(false);

  protected mensajeNombre(): string {
    const control = this.form().controls.nombre;
    if (control.hasError('required')) return 'El nombre es obligatorio.';
    if (control.hasError('maxlength')) return 'El nombre tiene como máximo 120 caracteres.';
    return '';
  }

  protected mensajePrecio(): string {
    const control = this.form().controls.precio;
    if (control.hasError('required')) return 'El precio es obligatorio.';
    if (control.hasError('min')) return 'El precio no puede ser negativo.';
    return '';
  }
}
