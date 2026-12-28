import { Component, inject, input, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ProductoDto } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { FotoPicker } from './foto-picker';
import {
  ProductoCamposForm,
  crearProductoForm,
  dtoDesdeProductoForm,
} from './producto-campos-form';

export interface AltaProductoEvento {
  readonly dto: ProductoDto;
  readonly foto: File | null;
}

/** Panel izquierdo de alta rápida de productos con selector opcional de foto. */
@Component({
  selector: 'app-producto-alta-panel',
  imports: [ReactiveFormsModule, AppIcon, FotoPicker, ProductoCamposForm],
  host: { class: 'block lg:col-span-2' },
  template: `
    <section
      class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      aria-label="Agregar producto nuevo"
    >
      <h2 class="text-xl font-bold text-stone-800">Agregar producto nuevo</h2>
      <p class="mt-1 text-sm text-stone-500">Completá estos datos para sumarlo a la caja.</p>

      <form [formGroup]="form" (ngSubmit)="enviar()" novalidate class="mt-6">
        <app-producto-campos-form
          [form]="form"
          idPrefix="prod"
          [categoriasSugeridas]="categoriasSugeridas()"
          [numerado]="true"
        />

        <span class="mt-5 block text-sm font-semibold text-stone-800" id="prod-foto-label">
          6. Foto del producto <span class="font-normal text-stone-500">(opcional)</span>
        </span>
        <div class="mt-1.5" aria-labelledby="prod-foto-label">
          <app-foto-picker
            [reiniciar]="reiniciarFoto()"
            botonTexto="Elegir foto"
            label="Foto del producto nuevo"
            (archivoCambiado)="foto.set($event)"
          />
        </div>

        @if (error()) {
          <p
            class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            role="alert"
          >
            {{ error() }}
          </p>
        }

        <button
          type="submit"
          [disabled]="enviando() || form.invalid"
          class="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                 text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <app-icon name="plus" class="h-5 w-5" />
          {{ enviando() ? 'Guardando…' : 'Guardar producto nuevo' }}
        </button>
      </form>
    </section>
  `,
})
export class ProductoAltaPanel {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly categoriasSugeridas = input.required<readonly string[]>();
  readonly enviando = input(false);
  readonly error = input<string | null>(null);

  readonly guardar = output<AltaProductoEvento>();

  protected readonly form = crearProductoForm(this.fb);
  protected readonly foto = signal<File | null>(null);
  protected readonly reiniciarFoto = signal(0);

  resetear(): void {
    this.form.reset();
    this.foto.set(null);
    this.reiniciarFoto.update((v) => v + 1);
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.guardar.emit({
      dto: dtoDesdeProductoForm(this.form),
      foto: this.foto(),
    });
  }
}
