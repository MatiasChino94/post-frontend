import { Service, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly mensaje: string;
}

let siguienteId = 1;

/** Avisos flotantes para toda la app. Reemplaza cualquier `alert()`. */
@Service()
export class ToastService {
  private readonly toastsSig = signal<readonly Toast[]>([]);
  readonly toasts = this.toastsSig.asReadonly();

  mostrar(kind: ToastKind, mensaje: string): void {
    const id = siguienteId++;
    this.toastsSig.update((actuales) => [...actuales, { id, kind, mensaje }]);
    setTimeout(() => this.cerrar(id), 4500);
  }

  exito(mensaje: string): void {
    this.mostrar('success', mensaje);
  }

  error(mensaje: string): void {
    this.mostrar('error', mensaje);
  }

  info(mensaje: string): void {
    this.mostrar('info', mensaje);
  }

  cerrar(id: number): void {
    this.toastsSig.update((actuales) => actuales.filter((t) => t.id !== id));
  }
}
