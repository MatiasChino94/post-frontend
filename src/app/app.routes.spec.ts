import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideLocationMocks } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { LoginPage } from './features/login/login.page';

describe('rutas principales', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideLocationMocks(),
      ],
      teardown: { destroyAfterEach: true },
    });
    harness = await RouterTestingHarness.create('/login');
    router = TestBed.inject(Router);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('sin sesión, /login renderiza la página de login (sin loop de redirects)', () => {
    expect(router.url).toBe('/login');
    expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(LoginPage);
  });

  it('sin sesión, una ruta privada redirige al login', async () => {
    await harness.navigateByUrl('/pos');

    expect(router.url).toBe('/login');
    expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(LoginPage);
  });
});
