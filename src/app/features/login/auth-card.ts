import { Component, input } from '@angular/core';
import { AppIcon } from '../../shared/icons/app-icon';

/** Tarjeta centrada compartida por login y registro. */
@Component({
  selector: 'app-auth-card',
  imports: [AppIcon],
  template: `
    <div class="grid min-h-dvh place-items-center bg-ink-50 p-4">
      <section
        class="w-full max-w-md rounded-2xl border border-ink-800/60 bg-white px-8 py-10 shadow-sm"
        [attr.aria-label]="title()"
      >
        <div class="flex flex-col items-center text-center">
          <span class="rounded-2xl bg-ink-800 p-3 text-white">
            <app-icon name="store" class="h-10 w-10" />
          </span>
          <h1 class="mt-4 text-2xl font-bold text-stone-800">{{ title() }}</h1>
          <p class="mt-1 text-sm text-stone-500">{{ subtitle() }}</p>
        </div>

        <div class="mt-8">
          <ng-content />
        </div>
      </section>
    </div>
  `,
})
export class AuthCard {
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
}
