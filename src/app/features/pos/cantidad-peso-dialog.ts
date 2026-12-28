import {
  AfterViewInit,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { startWith } from 'rxjs';
import { Producto } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import {
  formatearGramos,
  formatearKg,
  gramosDesdeKg,
  kgDesdeGramos,
  redondearKg,
} from '../../shared/unidad-venta';
import { redondear2, redondear3 } from './carrito';

type UnidadPeso = 'g' | 'kg';
type Modo = 'peso' | 'monto';

interface PresetPeso {
  readonly label: string;
  readonly valor: number;
  readonly unidad: UnidadPeso;
}

const PRESETS: readonly PresetPeso[] = [
  { label: '100 g', valor: 100, unidad: 'g' },
  { label: '250 g', valor: 250, unidad: 'g' },
  { label: '500 g', valor: 500, unidad: 'g' },
  { label: '1 kg', valor: 1, unidad: 'kg' },
];

/** Acepta coma o punto decimal. */
function parsearNumero(texto: string): number | null {
  const limpio = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  const valor = Number(limpio);
  return Number.isFinite(valor) ? valor : null;
}

/**
 * Busca la cantidad en kg con la menor cantidad de decimales (entre 3 y 9)
 * cuyo subtotal redondeado a centavos sea exactamente el monto pedido.
 * El backend acepta y redondea cantidades de kg con 9 decimales.
 */
function kgExactoParaMonto(tope: number, precioKg: number): number | null {
  const objetivo = tope / precioKg;
  for (let decimales = 3; decimales <= 9; decimales++) {
    const factor = 10 ** decimales;
    const base = Math.round(objetivo * factor);
    for (const delta of [0, 1, -1]) {
      const unidades = base + delta;
      if (unidades <= 0) continue;
      const candidato = redondearKg(unidades / factor);
      if (redondear2(precioKg * candidato) === tope) return candidato;
    }
  }
  return null;
}

/**
 * Pide la cantidad real para productos que se venden por peso: por gramos/kg
 * o por monto en pesos (calcula la cantidad exacta para que el subtotal
 * coincida con el monto pedido, aunque dé decimales).
 * La venta se guarda en kg; acá solo hay vista previa.
 */
@Component({
  selector: 'app-cantidad-peso-dialog',
  imports: [ReactiveFormsModule, AppIcon, MonedaPipe],
  host: {
    '(document:keydown.escape)': 'cancelar()',
  },
  template: `
    <div
      class="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink-950/50 p-4"
      role="presentation"
      (click)="cancelar()"
    >
      <section
        class="w-full max-w-md rounded-2xl border border-ink-800/60 bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="peso-titulo"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 id="peso-titulo" class="text-xl font-bold text-stone-800">¿Cuánto lleva?</h2>
            <p class="mt-0.5 truncate text-sm font-semibold text-stone-700">
              {{ producto().nombre }}
            </p>
            <p class="text-sm text-stone-500">{{ producto().precio | moneda }} por kg</p>
          </div>
          <button
            type="button"
            (click)="cancelar()"
            aria-label="Cancelar y volver"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50"
          >
            <app-icon name="x" class="h-5 w-5" />
          </button>
        </div>

        <div
          class="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-stone-300 bg-stone-50 p-1"
          role="radiogroup"
          aria-label="Cómo cargar la cantidad"
        >
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="modo() === 'peso'"
            (click)="cambiarModo('peso')"
            class="h-10 rounded-lg text-sm font-bold transition-colors"
            [class.bg-ink-800]="modo() === 'peso'"
            [class.text-white]="modo() === 'peso'"
            [class.text-stone-600]="modo() !== 'peso'"
          >
            Por peso
          </button>
          <button
            type="button"
            role="radio"
            [attr.aria-checked]="modo() === 'monto'"
            (click)="cambiarModo('monto')"
            class="h-10 rounded-lg text-sm font-bold transition-colors"
            [class.bg-ink-800]="modo() === 'monto'"
            [class.text-white]="modo() === 'monto'"
            [class.text-stone-600]="modo() !== 'monto'"
          >
            Por monto
          </button>
        </div>

        <label for="peso-cantidad" class="mt-4 block text-sm font-semibold text-stone-700">
          {{ modo() === 'monto' ? 'Monto que pidió el cliente' : 'Cantidad' }}
        </label>
        <div class="mt-1.5 flex items-center gap-2">
          @if (modo() === 'monto') {
            <span
              class="flex h-12 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-stone-50 text-lg font-bold text-stone-600"
              aria-hidden="true"
            >
              $
            </span>
          }
          <input
            #inputCantidad
            id="peso-cantidad"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            [placeholder]="modo() === 'monto' ? '1000' : unidad() === 'g' ? '250' : '0,25'"
            [formControl]="valor"
            (keydown.enter)="confirmar()"
            [attr.aria-invalid]="mensajeError() ? 'true' : null"
            [attr.aria-describedby]="mensajeError() ? 'peso-error' : null"
            class="h-12 w-full min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 text-lg font-bold text-stone-800"
          />
          @if (modo() === 'peso') {
            <div
              class="flex shrink-0 rounded-xl border border-stone-300 bg-stone-50 p-1"
              role="radiogroup"
              aria-label="Unidad de la cantidad"
            >
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="unidad() === 'g'"
                (click)="cambiarUnidad('g')"
                class="h-10 rounded-lg px-4 text-sm font-bold transition-colors"
                [class.bg-ink-800]="unidad() === 'g'"
                [class.text-white]="unidad() === 'g'"
                [class.text-stone-600]="unidad() !== 'g'"
              >
                g
              </button>
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="unidad() === 'kg'"
                (click)="cambiarUnidad('kg')"
                class="h-10 rounded-lg px-4 text-sm font-bold transition-colors"
                [class.bg-ink-800]="unidad() === 'kg'"
                [class.text-white]="unidad() === 'kg'"
                [class.text-stone-600]="unidad() !== 'kg'"
              >
                kg
              </button>
            </div>
          }
        </div>

        @if (mensajeError(); as mensaje) {
          <p id="peso-error" class="mt-1.5 text-xs font-medium text-danger-600" role="alert">
            {{ mensaje }}
          </p>
        }

        @if (modo() === 'peso') {
          <div class="mt-3 flex flex-wrap gap-2" role="group" aria-label="Cantidades rápidas">
            @for (preset of presets; track preset.label) {
              <button
                type="button"
                (click)="aplicarPreset(preset)"
                class="h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                {{ preset.label }}
              </button>
            }
          </div>
        }

        <div class="mt-5 rounded-2xl bg-ink-50 px-5 py-4" role="status" aria-live="polite">
          @if (cantidadKg(); as kg) {
            <div class="flex items-end justify-between gap-3">
              <div>
                <p class="text-2xl font-bold text-stone-800">
                  {{ formatearGramos(kg) }}
                </p>
                <p class="mt-0.5 text-sm text-stone-500">
                  = {{ formatearKg(kg) }} × {{ producto().precio | moneda }} / kg
                </p>
              </div>
              <div class="text-right">
                <p class="text-xs font-bold tracking-wide text-stone-500 uppercase">Subtotal</p>
                <p class="text-xl font-bold text-stone-800">{{ subtotal() | moneda }}</p>
              </div>
            </div>
            @if (modo() === 'monto' && topeMonto(); as tope) {
              <p class="mt-3 border-t border-ink-800/10 pt-2 text-xs text-stone-600">
                Tope del cliente: <strong>{{ tope | moneda }}</strong>
              </p>
            }
          } @else {
            <p class="text-sm text-stone-500">
              @if (modo() === 'monto') {
                Ingresá el monto que pidió el cliente para calcular la cantidad exacta.
              } @else {
                Ingresá la cantidad en gramos o kg para ver cuánto lleva y el subtotal.
              }
            </p>
          }
        </div>

        <div class="mt-6 flex justify-end gap-2 border-t border-stone-200 pt-5">
          <button
            type="button"
            (click)="cancelar()"
            class="h-12 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            (click)="confirmar()"
            [disabled]="!puedeConfirmar()"
            class="flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 text-base font-bold text-white
                   transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <app-icon name="check" class="h-5 w-5" />
            Agregar al ticket
          </button>
        </div>
      </section>
    </div>
  `,
})
export class CantidadPesoDialog implements AfterViewInit {
  readonly producto = input.required<Producto>();
  readonly confirmada = output<number>();
  readonly cancelada = output<void>();

  protected readonly presets = PRESETS;
  protected readonly formatearGramos = formatearGramos;
  protected readonly formatearKg = formatearKg;

  protected readonly modo = signal<Modo>('peso');
  protected readonly unidad = signal<UnidadPeso>('g');
  protected readonly valor = new FormControl('', { nonNullable: true });

  private readonly texto = toSignal(this.valor.valueChanges.pipe(startWith(this.valor.value)), {
    initialValue: '',
  });

  private readonly inputCantidad = viewChild<ElementRef<HTMLInputElement>>('inputCantidad');

  private readonly analisis = computed<{
    readonly kg: number | null;
    readonly error: string | null;
    readonly tope: number | null;
  }>(() => {
    const texto = this.texto().trim();
    if (!texto) return { kg: null, error: null, tope: null };
    const numero = parsearNumero(texto);
    if (numero === null) {
      return {
        kg: null,
        error:
          this.modo() === 'monto'
            ? 'Ingresá un monto válido (ej. 1000).'
            : 'Ingresá un número válido (ej. 250).',
        tope: null,
      };
    }
    if (numero <= 0) {
      return {
        kg: null,
        error:
          this.modo() === 'monto'
            ? 'El monto tiene que ser mayor a 0.'
            : 'La cantidad tiene que ser mayor a 0.',
        tope: null,
      };
    }
    if (this.modo() === 'monto') {
      const centavos = numero * 100;
      if (Math.abs(centavos - Math.round(centavos)) > 1e-6) {
        return {
          kg: null,
          error: 'En pesos se admiten hasta 2 decimales (centavos).',
          tope: null,
        };
      }
      const tope = redondear2(numero);
      const precioKg = redondear2(this.producto().precio);
      if (!(precioKg > 0)) {
        return { kg: null, error: 'El producto no tiene un precio válido.', tope: null };
      }
      const kg = kgExactoParaMonto(tope, precioKg);
      if (kg === null) {
        return {
          kg: null,
          error: 'No se puede calcular una cantidad exacta para ese monto.',
          tope,
        };
      }
      return { kg, error: null, tope };
    }
    if (this.unidad() === 'g') {
      if (!Number.isInteger(numero)) {
        return {
          kg: null,
          error: 'En gramos la cantidad tiene que ser un número entero.',
          tope: null,
        };
      }
      return { kg: redondear3(kgDesdeGramos(numero)), error: null, tope: null };
    }
    const milesimas = numero * 1000;
    if (Math.abs(milesimas - Math.round(milesimas)) > 1e-6) {
      return {
        kg: null,
        error: 'En kg se admiten hasta 3 decimales (mínimo 1 g).',
        tope: null,
      };
    }
    const kg = redondear3(Math.round(milesimas) / 1000);
    if (kg <= 0) return { kg: null, error: 'La cantidad mínima es 1 g.', tope: null };
    return { kg, error: null, tope: null };
  });

  protected readonly mensajeError = computed(() => this.analisis().error);
  protected readonly cantidadKg = computed(() => this.analisis().kg);
  protected readonly topeMonto = computed(() => this.analisis().tope);
  protected readonly puedeConfirmar = computed(() => this.cantidadKg() !== null);

  protected readonly subtotal = computed<number | null>(() => {
    const kg = this.cantidadKg();
    return kg === null ? null : redondear2(this.producto().precio * kg);
  });

  ngAfterViewInit(): void {
    const input = this.inputCantidad()?.nativeElement;
    input?.focus();
    input?.select();
  }

  protected cambiarModo(modo: Modo): void {
    if (modo === this.modo()) return;
    this.modo.set(modo);
    this.valor.setValue('');
    this.inputCantidad()?.nativeElement.focus();
  }

  protected aplicarPreset(preset: PresetPeso): void {
    this.unidad.set(preset.unidad);
    this.valor.setValue(String(preset.valor));
    this.inputCantidad()?.nativeElement.focus();
  }

  protected cambiarUnidad(nueva: UnidadPeso): void {
    if (nueva === this.unidad()) return;
    const kg = this.cantidadKg();
    this.unidad.set(nueva);
    if (kg === null) {
      this.valor.setValue('');
    } else if (nueva === 'kg') {
      this.valor.setValue(String(kg).replace('.', ','));
    } else {
      this.valor.setValue(String(gramosDesdeKg(kg)));
    }
    this.inputCantidad()?.nativeElement.focus();
  }

  protected confirmar(): void {
    const kg = this.cantidadKg();
    if (kg === null) return;
    this.confirmada.emit(kg);
  }

  protected cancelar(): void {
    this.cancelada.emit();
  }
}
