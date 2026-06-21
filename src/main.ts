// polyfill for libraries that expect a Node-like global variable
// (window as any).global = window;

import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

bootstrapApplication(AppComponent, appConfig)
  .catch(() => {
    // Bootstrap failure is handled by Angular's error reporting.
  });
