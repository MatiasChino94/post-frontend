import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { AyudaDialog } from '../shared/ayuda-dialog';
import { AppIcon, AppIconName } from '../shared/icons/app-icon';

interface SectionInfo {
  readonly title: string;
  readonly subtitle: string;
  readonly icon: AppIconName;
  /** En el POS el header muestra accesos rápidos; en el resto, "Volver a la Caja". */
  readonly isHub: boolean;
}

const SECTIONS: Readonly<Record<string, SectionInfo>> = {
  pos: {
    title: 'Almacen Norma',
    subtitle: 'Caja de mostrador · Turno de hoy',
    icon: 'store',
    isHub: true,
  },
  productos: {
    title: 'Productos y Precios',
    subtitle: 'Almacen Norma · Agregar nuevos o cambiar precios',
    icon: 'tag',
    isHub: false,
  },
  ventas: {
    title: 'Ventas de hoy',
    subtitle: 'Almacen Norma · Resumen del turno actual',
    icon: 'receipt',
    isHub: false,
  },
  caja: {
    title: 'Caja',
    subtitle: 'Almacen Norma · Apertura, movimientos y cierre',
    icon: 'calculator',
    isHub: false,
  },
  reportes: {
    title: 'Reportes',
    subtitle: 'Almacen Norma · Resumen por período',
    icon: 'chart',
    isHub: false,
  },
};

const DEFAULT_SECTION: SectionInfo = SECTIONS['pos']!;

/**
 * Shell según las referencias visuales (`docs/referencias/`):
 * header superior azul marino; en POS actúa como hub de accesos,
 * en el resto ofrece "Volver a la Caja".
 */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, AppIcon, AyudaDialog],
  template: `
    <div class="flex min-h-dvh flex-col">
      <header class="bg-ink-800 text-white shadow-sm">
        <div
          class="flex min-h-18 flex-wrap items-center justify-between gap-3 px-4 py-3
                 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:px-6"
        >
          <div class="flex items-center gap-3 lg:justify-self-start">
            <span class="rounded-lg bg-white p-2 text-ink-800">
              <app-icon [name]="section().icon" class="h-7 w-7" />
            </span>
            <div>
              <p class="text-lg leading-tight font-bold">{{ section().title }}</p>
              <p class="text-xs text-ink-200">{{ section().subtitle }}</p>
            </div>
          </div>

          <div
            class="order-3 flex w-full justify-center lg:order-none lg:w-auto lg:justify-self-center"
          >
            @if (section().isHub) {
              <nav
                aria-label="Accesos rápidos"
                class="flex flex-wrap items-center justify-center gap-2"
              >
                <a
                  routerLink="/productos"
                  class="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold
                       text-ink-800 transition-colors hover:bg-ink-100"
                >
                  <app-icon name="tag" class="h-5 w-5" />
                  Productos y Precios
                </a>
                <a
                  routerLink="/ventas"
                  class="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold
                       text-ink-800 transition-colors hover:bg-ink-100"
                >
                  <app-icon name="receipt" class="h-5 w-5" />
                  Ventas de hoy
                </a>
                <a
                  routerLink="/caja"
                  class="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold
                       text-ink-800 transition-colors hover:bg-ink-100"
                >
                  <app-icon name="calculator" class="h-5 w-5" />
                  Caja
                </a>
                <button
                  type="button"
                  (click)="mostrarAyuda.set(true)"
                  class="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold
                       text-ink-800 transition-colors hover:bg-ink-100"
                >
                  <app-icon name="help-circle" class="h-5 w-5" />
                  Ayuda rápida
                </button>
              </nav>
            } @else {
              <a
                routerLink="/pos"
                class="flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold
                     text-ink-800 transition-colors hover:bg-ink-100"
              >
                <app-icon name="arrow-left" class="h-5 w-5" />
                Volver a la Caja
              </a>
            }
          </div>

          <div class="flex items-center gap-3 lg:justify-self-end">
            <span class="hidden items-center gap-2 text-sm text-ink-100 xl:flex">
              <app-icon name="user" class="h-5 w-5" />
              {{ auth.usuario()?.usuario ?? '' }}
            </span>
            <button
              type="button"
              (click)="auth.logout()"
              class="flex h-10 items-center gap-2 rounded-xl border border-white/40 px-3 text-sm
                     font-semibold text-white transition-colors hover:bg-white/10"
            >
              <app-icon name="logout" class="h-5 w-5" />
              Salir
            </button>
          </div>
        </div>
      </header>

      <main class="flex-1 p-4 lg:p-6">
        <router-outlet />
      </main>
    </div>

    @if (mostrarAyuda()) {
      <app-ayuda-dialog (cerrado)="mostrarAyuda.set(false)" />
    }
  `,
})
export class AppLayout {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly section = signal<SectionInfo>(this.sectionFromUrl(this.router.url));
  protected readonly mostrarAyuda = signal(false);

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((event) => this.section.set(this.sectionFromUrl(event.urlAfterRedirects)));
  }

  private sectionFromUrl(url: string): SectionInfo {
    const segment = url.split('/').filter(Boolean)[0] ?? 'pos';
    return SECTIONS[segment] ?? DEFAULT_SECTION;
  }
}
