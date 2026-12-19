import { Component, input } from '@angular/core';

export type AppIconName =
  | 'store'
  | 'tag'
  | 'receipt'
  | 'help-circle'
  | 'arrow-left'
  | 'search'
  | 'cash'
  | 'bank'
  | 'grid'
  | 'chart'
  | 'calculator'
  | 'lock'
  | 'eye'
  | 'eye-off'
  | 'user'
  | 'camera'
  | 'pencil'
  | 'trash'
  | 'plus'
  | 'minus'
  | 'check'
  | 'x'
  | 'package'
  | 'logout';

/**
 * Íconos de línea propios (trazo 2, currentColor), sin dependencias.
 * El tamaño lo controla el padre con clases de tamaño (ej. `h-5 w-5`):
 * el host ocupa el 100% de ese espacio.
 */
@Component({
  selector: 'app-icon',
  styles: [
    `
      :host {
        display: block;
      }
      svg {
        display: block;
        width: 100%;
        height: 100%;
      }
    `,
  ],
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      @switch (name()) {
        @case ('store') {
          <path d="M3 9l1.6-5h14.8L21 9" />
          <path d="M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0" />
          <path d="M5 11.5V20h14v-8.5" />
          <path d="M9.5 20v-5h5v5" />
        }
        @case ('tag') {
          <path d="M12.6 2.6H3v9.6l8.7 8.7a2 2 0 0 0 2.8 0l6.8-6.8a2 2 0 0 0 0-2.8l-8.7-8.7Z" />
          <circle cx="7.5" cy="7.5" r="1.3" />
        }
        @case ('receipt') {
          <path d="M5 2h14v20l-2.4-1.6-2.6 1.6-2-1.6L10 22l-2.6-1.6L5 22Z" />
          <path d="M8.5 7h7M8.5 11h7M8.5 15h4" />
        }
        @case ('help-circle') {
          <circle cx="12" cy="12" r="10" />
          <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2.6-3 4" />
          <path d="M12 17h.01" />
        }
        @case ('arrow-left') {
          <path d="M19 12H5" />
          <path d="m12 19-7-7 7-7" />
        }
        @case ('search') {
          <circle cx="11" cy="11" r="7" />
          <path d="m21 21-4.3-4.3" />
        }
        @case ('cash') {
          <rect x="2" y="6" width="20" height="12" rx="2" />
          <circle cx="12" cy="12" r="3" />
          <path d="M6 12h.01M18 12h.01" />
        }
        @case ('bank') {
          <path d="M3 21h18" />
          <path d="M4 18h16" />
          <path d="M6 18v-7M10 18v-7M14 18v-7M18 18v-7" />
          <path d="m12 3 9 5H3Z" />
        }
        @case ('grid') {
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
        }
        @case ('chart') {
          <path d="M4 20V10M12 20V4M20 20v-8" />
        }
        @case ('calculator') {
          <rect x="5" y="2" width="14" height="20" rx="2" />
          <path d="M8.5 7h7" />
          <path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" />
        }
        @case ('lock') {
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        }
        @case ('eye') {
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        }
        @case ('eye-off') {
          <path
            d="M9.9 5.2A9.5 9.5 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-2.9 3.7M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.5 0 2.8-.3 4-.9"
          />
          <path d="m3 3 18 18" />
        }
        @case ('user') {
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.4-3.8 4.6-6 8-6s6.6 2.2 8 6" />
        }
        @case ('camera') {
          <path
            d="M4 7h3l2-2.5h6L17 7h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Z"
          />
          <circle cx="12" cy="13" r="3.5" />
        }
        @case ('pencil') {
          <path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        }
        @case ('trash') {
          <path d="M3 6h18" />
          <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
          <path d="m19 6-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
        }
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('minus') {
          <path d="M5 12h14" />
        }
        @case ('check') {
          <path d="M20 6 9 17l-5-5" />
        }
        @case ('x') {
          <path d="M18 6 6 18M6 6l12 12" />
        }
        @case ('package') {
          <path d="m12 2 9 5v10l-9 5-9-5V7Z" />
          <path d="m3 7 9 5 9-5" />
          <path d="M12 22V12" />
        }
        @case ('logout') {
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <path d="m16 17 5-5-5-5" />
          <path d="M21 12H9" />
        }
      }
    </svg>
  `,
})
export class AppIcon {
  readonly name = input.required<AppIconName>();
}
