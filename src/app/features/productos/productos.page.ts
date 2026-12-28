import { Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { Producto } from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { ProductosService } from '../../services/productos.service';
import { AltaProductoEvento, ProductoAltaPanel } from './producto-alta-panel';
import { ProductoDialog } from './producto-dialog';
import { ProductosLista } from './productos-lista';

const LIMITE = 50;
const CATEGORIAS_SUGERIDAS: readonly string[] = [
  'Galletitas',
  'Fiambres',
  'Panadería',
  'Golosinas',
  'Lacteos',
  'Bebidas',
  'Art.Limpieza',
  'Cigarrillos',
  'Perfumería',
  'Analgesicos',
  'Otros',
];

/**
 * Contenedor de la pantalla Productos y Precios:
 * conecta `ProductosService` y `ToastService` con los bloques de alta, listado y edición.
 */
@Component({
  selector: 'app-productos-page',
  imports: [ProductoAltaPanel, ProductosLista, ProductoDialog],
  template: `
    <div class="mx-auto w-full max-w-6xl">
      <h1 class="text-2xl font-bold text-stone-800">Productos y Precios</h1>
      <p class="mt-1 text-sm text-stone-500">Agregar nuevos o cambiar precios del almacén.</p>

      <div class="mt-6 grid items-start gap-6 lg:grid-cols-5">
        <app-producto-alta-panel
          [categoriasSugeridas]="categoriasSugeridas"
          [enviando]="enviandoAlta()"
          [error]="errorAlta()"
          (guardar)="crear($event)"
        />

        <app-productos-lista
          [productos]="productos()"
          [total]="total()"
          [pagina]="pagina()"
          [totalPaginas]="totalPaginas()"
          [cargando]="cargando()"
          [errorCarga]="errorCarga()"
          [terminoBuscado]="terminoBuscado()"
          [incluirInactivos]="incluirInactivos()"
          (terminoCambiado)="alCambiarTermino($event)"
          (incluirInactivosCambiado)="alCambiarInactivos($event)"
          (paginaCambiada)="cargarPagina($event)"
          (reintentar)="cargar()"
          (editar)="productoEnEdicion.set($event)"
        />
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
  private readonly productosService = inject(ProductosService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly categoriasSugeridas = CATEGORIAS_SUGERIDAS;

  protected readonly productos = signal<readonly Producto[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(1);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly terminoBuscado = signal('');
  protected readonly incluirInactivos = signal(false);

  protected readonly enviandoAlta = signal(false);
  protected readonly errorAlta = signal<string | null>(null);
  protected readonly productoEnEdicion = signal<Producto | null>(null);

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  private readonly panelAlta = viewChild(ProductoAltaPanel);
  private listaSub?: Subscription;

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
          if (respuesta.productos.length === 0 && respuesta.total > 0) {
            const ultima = Math.ceil(respuesta.total / LIMITE);
            if (respuesta.pagina > ultima) this.cargarPagina(ultima);
          }
        },
        error: (err: unknown) => this.errorCarga.set(mensajeErrorHttp(err)),
      });
  }

  protected crear(evento: AltaProductoEvento): void {
    this.enviandoAlta.set(true);
    this.errorAlta.set(null);
    this.productosService
      .crear(evento.dto)
      .pipe(
        finalize(() => this.enviandoAlta.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (productoCreado) => this.subirFotoSiHay(productoCreado, evento.foto),
        error: (err: unknown) => this.errorAlta.set(mensajeErrorHttp(err)),
      });
  }

  private subirFotoSiHay(productoCreado: Producto, foto: File | null): void {
    const limpiarYRecargar = () => {
      this.panelAlta()?.resetear();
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

  protected alCambiarTermino(termino: string): void {
    this.terminoBuscado.set(termino);
    this.pagina.set(1);
    this.cargarPagina(1);
  }

  protected alCambiarInactivos(incluir: boolean): void {
    this.incluirInactivos.set(incluir);
    this.pagina.set(1);
    this.cargarPagina(1);
  }
}
