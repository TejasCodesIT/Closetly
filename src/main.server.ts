import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
import { AppComponent } from './app/app.component';
import { config } from './app/app.config.server';
import { environment } from './environments/environment';

const bootstrap = (context: BootstrapContext) => {
  console.log('[SSR BOOTSTRAP] environment.apiUrl =', environment.apiUrl);
  return bootstrapApplication(AppComponent, config, context);
};

export default bootstrap;
