import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideClientHydration, withNoHttpTransferCache } from '@angular/platform-browser';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor])),
    // Pages are prerendered at build time. A transferred HTTP cache would pin visitors to
    // build-day prices and hours, so HomeComponent shows the snapshot and then refetches.
    provideClientHydration(withNoHttpTransferCache()),
  ]
};
