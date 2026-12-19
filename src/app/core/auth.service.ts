import { computed, inject, Service, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from './api.config';
import { Credenciales, LoginRespuesta, UsuarioMe, UsuarioSesion } from './models';

const TOKEN_KEY = 'don-tito-token';
const USUARIO_KEY = 'don-tito-usuario';

function tokenVencido(token: string): boolean {
  try {
    const payload = token.split('.')[1];
    if (!payload) return true;
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const datos = JSON.parse(json) as { exp?: unknown };
    return typeof datos.exp !== 'number' || datos.exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

/**
 * Sesión con signals: token JWT (8 h) + usuario cacheado en localStorage.
 * Al arrancar, `init()` valida contra `GET /auth/me`.
 */
@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly tokenSig = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  private readonly usuarioSig = signal<UsuarioSesion | null>(this.leerUsuarioGuardado());

  readonly usuario = this.usuarioSig.asReadonly();
  readonly token = this.tokenSig.asReadonly();

  /** Hay sesión si existe token y no venció al momento de leerlo. */
  readonly sesionVigente = computed(() => {
    const token = this.tokenSig();
    return token !== null && !tokenVencido(token);
  });

  /** Validación inicial contra el back; si el token no sirve, se limpia. */
  async init(): Promise<void> {
    const token = this.tokenSig();
    if (!token || tokenVencido(token)) return;
    try {
      const me = await firstValueFrom(this.me());
      this.usuarioSig.set({ id: me.id, usuario: me.usuario });
      localStorage.setItem(USUARIO_KEY, JSON.stringify(this.usuarioSig()));
    } catch {
      this.limpiarSesion();
    }
  }

  login(credenciales: Credenciales): Observable<LoginRespuesta> {
    return this.http.post<LoginRespuesta>(`${API_BASE}/auth/login`, credenciales).pipe(
      tap((respuesta) => {
        this.tokenSig.set(respuesta.token);
        this.usuarioSig.set(respuesta.usuario);
        localStorage.setItem(TOKEN_KEY, respuesta.token);
        localStorage.setItem(USUARIO_KEY, JSON.stringify(respuesta.usuario));
      }),
    );
  }

  /** Solo funciona para el primer usuario; después el back responde 403. No devuelve token. */
  registrar(credenciales: Credenciales): Observable<UsuarioSesion> {
    return this.http.post<UsuarioSesion>(`${API_BASE}/auth/registro`, credenciales);
  }

  me(): Observable<UsuarioMe> {
    return this.http.get<UsuarioMe>(`${API_BASE}/auth/me`);
  }

  logout(): void {
    this.limpiarSesion();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  /** Limpia todo sin navegar (lo usa el interceptor ante un 401). */
  limpiarSesion(): void {
    this.tokenSig.set(null);
    this.usuarioSig.set(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USUARIO_KEY);
  }

  private leerUsuarioGuardado(): UsuarioSesion | null {
    try {
      const crudo = localStorage.getItem(USUARIO_KEY);
      return crudo ? (JSON.parse(crudo) as UsuarioSesion) : null;
    } catch {
      return null;
    }
  }
}
