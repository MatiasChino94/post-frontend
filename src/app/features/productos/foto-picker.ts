import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { AppIcon } from '../../shared/icons/app-icon';

export const MAX_FOTO_BYTES = 2 * 1024 * 1024;
export const FORMATOS_FOTO = ['image/jpeg', 'image/png', 'image/webp'] as const;

/**
 * Validación espejo del back (multer): JPG/PNG/WebP y máximo 2 MB.
 * Devuelve el mensaje de error o null si la foto es válida.
 */
export function validarFoto(archivo: File): string | null {
  if (!FORMATOS_FOTO.includes(archivo.type as (typeof FORMATOS_FOTO)[number])) {
    return 'Formato de imagen inválido. Solo JPG, PNG o WEBP.';
  }
  if (archivo.size > MAX_FOTO_BYTES) {
    return 'La imagen supera el máximo de 2 MB.';
  }
  return null;
}

/**
 * Selector de foto con preview local. Solo maneja la foto *pendiente*:
 * el padre decide cuándo subirla (tras crear/editar el producto).
 * Subir el input `reiniciar` (signal del padre) limpia la selección.
 */
@Component({
  selector: 'app-foto-picker',
  imports: [AppIcon],
  template: `
    <div class="flex items-center gap-4">
      <div
        class="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed
               border-stone-300 bg-stone-50 text-stone-400"
      >
        @if (preview(); as url) {
          <img [src]="url" alt="Foto elegida" class="h-full w-full object-cover" />
        } @else if (imagenActual(); as actual) {
          <img [src]="actual" alt="Foto actual del producto" class="h-full w-full object-cover" />
        } @else {
          <app-icon name="camera" class="h-8 w-8" />
        }
      </div>

      <div class="min-w-0 flex-1">
        <input
          #inputFoto
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="sr-only"
          [attr.aria-label]="label()"
          (change)="alElegir($event)"
        />
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="inputFoto.click()"
            class="flex h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm
                   font-semibold text-stone-700 transition-colors hover:bg-stone-50"
          >
            <app-icon name="camera" class="h-5 w-5" />
            {{ archivo() ? 'Cambiar foto' : botonTexto() }}
          </button>
          @if (archivo()) {
            <button
              type="button"
              (click)="quitarSeleccion()"
              class="h-11 rounded-xl border border-danger-600/40 bg-white px-4 text-sm font-semibold
                     text-danger-700 transition-colors hover:bg-danger-50"
            >
              Quitar
            </button>
          }
        </div>
        <p class="mt-1.5 truncate text-xs text-stone-500">
          {{ archivo()?.name ?? 'Sin foto elegida' }}
        </p>
        @if (error(); as mensaje) {
          <p class="mt-1 text-xs font-medium text-danger-600" role="alert">{{ mensaje }}</p>
        }
      </div>
    </div>
  `,
})
export class FotoPicker {
  /** URL completa de la foto ya guardada (para mostrarla si no hay pendiente). */
  readonly imagenActual = input<string | null>(null);
  readonly botonTexto = input('Elegir foto');
  readonly label = input('Foto del producto');
  /** Contador del padre: al cambiar, se limpia la selección pendiente. */
  readonly reiniciar = input(0);

  /** Emite el archivo elegido, o null si se quita la selección. */
  readonly archivoCambiado = output<File | null>();

  private readonly destroyRef = inject(DestroyRef);

  protected readonly archivo = signal<File | null>(null);
  protected readonly preview = signal<string | null>(null);
  protected readonly error = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.reiniciar();
      untracked(() => this.limpiarInterno());
    });
    this.destroyRef.onDestroy(() => this.liberarPreview());
  }

  protected alElegir(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    input.value = '';
    if (!archivo) return;

    const errorValidacion = validarFoto(archivo);
    if (errorValidacion) {
      this.error.set(errorValidacion);
      return;
    }
    this.error.set(null);
    this.liberarPreview();
    this.preview.set(URL.createObjectURL(archivo));
    this.archivo.set(archivo);
    this.archivoCambiado.emit(archivo);
  }

  protected quitarSeleccion(): void {
    this.limpiarInterno();
    this.archivoCambiado.emit(null);
  }

  private limpiarInterno(): void {
    if (!this.archivo()) return;
    this.liberarPreview();
    this.archivo.set(null);
    this.error.set(null);
  }

  private liberarPreview(): void {
    const url = this.preview();
    if (url) URL.revokeObjectURL(url);
    this.preview.set(null);
  }
}
