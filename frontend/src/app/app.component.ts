import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <a href="#top" class="skip-link" (click)="skipToMain($event)">Skip to main content</a>
    <router-outlet />
  `,
})
export class AppComponent {
  // With <base href="/">, a plain "#top" link would leave /menu, /book and /visit for the home page.
  skipToMain(event: Event) {
    event.preventDefault();
    const main = document.querySelector<HTMLElement>('main');
    if (!main) return;
    main.tabIndex = -1;
    main.focus();
  }
}
