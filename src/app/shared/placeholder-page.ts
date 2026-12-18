import { Component, input } from '@angular/core';

/**
 * Pantalla provisoria de Fase 0: confirma que el routing y el layout funcionan.
 * La funcionalidad real de cada feature llega en su fase correspondiente.
 */
@Component({
  selector: 'app-placeholder-page',
  template: `
    <section
      class="flex h-full min-h-64 flex-col items-center justify-center rounded-2xl border border-ink-800/50
             bg-white px-6 py-12 text-center shadow-sm"
    >
      <h1 class="text-2xl font-semibold text-stone-800">{{ title() }}</h1>
      <p class="mt-2 max-w-md text-sm text-stone-500">{{ description() }}</p>
      <span class="mt-4 rounded-full bg-peach-100 px-3 py-1 text-xs font-semibold text-peach-700">
        {{ phase() }}
      </span>
    </section>
  `,
})
export class PlaceholderPage {
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly phase = input.required<string>();
}
