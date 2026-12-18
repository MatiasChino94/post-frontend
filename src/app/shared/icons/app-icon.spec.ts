import { TestBed } from '@angular/core/testing';
import { AppIcon, AppIconName } from './app-icon';

describe('AppIcon', () => {
  const names: AppIconName[] = ['store', 'tag', 'receipt', 'cash', 'bank', 'arrow-left'];

  for (const name of names) {
    it(`should render an svg for "${name}"`, async () => {
      await TestBed.configureTestingModule({ imports: [AppIcon] }).compileComponents();
      const fixture = TestBed.createComponent(AppIcon);
      fixture.componentRef.setInput('name', name);
      fixture.detectChanges();

      const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
      expect(svg).toBeTruthy();
      expect(svg?.querySelector('path')).toBeTruthy();
    });
  }
});
