import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';

@Component({ selector: 'app-dummy-page', template: '' })
class DummyPage {}

function tokenFalso(expiraEnSegundos: number): string {
  const payload = btoa(
    JSON.stringify({
      id: 1,
      usuario: 'dontito',
      exp: Math.floor(Date.now() / 1000) + expiraEnSegundos,
    }),
  )
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
  return `header.${payload}.firma`;
}

describe('AuthService', () => {
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', component: DummyPage }]),
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('login guarda token y usuario, y la sesión queda vigente', () => {
    const auth = TestBed.inject(AuthService);
    const token = tokenFalso(3600);

    auth.login({ usuario: 'dontito', password: 'secreto' }).subscribe();
    const req = httpMock.expectOne((r) => r.url.endsWith('/auth/login') && r.method === 'POST');
    req.flush({ token, usuario: { id: 1, usuario: 'dontito' } });

    expect(auth.sesionVigente()).toBe(true);
    expect(auth.usuario()?.usuario).toBe('dontito');
    expect(localStorage.getItem('don-tito-token')).toBe(token);
  });

  it('un token vencido no cuenta como sesión vigente', () => {
    localStorage.setItem('don-tito-token', tokenFalso(-10));
    const auth = TestBed.inject(AuthService);
    expect(auth.sesionVigente()).toBe(false);
  });

  it('logout limpia la sesión', () => {
    localStorage.setItem('don-tito-token', tokenFalso(3600));
    const auth = TestBed.inject(AuthService);
    expect(auth.sesionVigente()).toBe(true);

    auth.logout();

    expect(auth.sesionVigente()).toBe(false);
    expect(localStorage.getItem('don-tito-token')).toBeNull();
  });
});
