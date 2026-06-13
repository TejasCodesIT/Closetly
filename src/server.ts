import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';

import express from 'express';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createProxyMiddleware } from 'http-proxy-middleware';

const serverDistFolder = dirname(fileURLToPath(import.meta.url));
const browserDistFolder = resolve(serverDistFolder, '../browser');

const backendUrl =
  process.env['BACKEND_URL'] || 'http://localhost:8080';
const backendHost = new URL(backendUrl).host;

const allowedHosts = process.env['NG_ALLOWED_HOSTS']
  ? process.env['NG_ALLOWED_HOSTS']
      .split(',')
      .map((host) => host.trim())
      .filter(Boolean)
  : ['localhost', '127.0.0.1', '::1'];

const app = express();
const angularApp = new AngularNodeAppEngine({ allowedHosts });

/**
 * Debug logging
 */
app.use((req, res, next) => {
  console.log(
    '[REQUEST]',
    req.method,
    req.originalUrl,
    'host=',
    req.headers.host
  );
  next();
});

/**
 * API Proxy
 */
const apiProxyOptions: any = {
  target: backendUrl,
  changeOrigin: true,
  secure: false,
  onProxyReq: (proxyReq: any, req: any, res: any) => {
    try {
      const backendHost = new URL(backendUrl).host;
      console.log('[PROXY REQ] ->', req.method, req.originalUrl, 'proxying to', backendUrl + req.originalUrl);
      proxyReq.setHeader('host', backendHost);
    } catch (e: any) {
      console.error('[PROXY REQ] error', e?.message || e);
    }
  },
  onProxyRes: (proxyRes: any, req: any, res: any) => {
    console.log('[PROXY RES]', req.method, req.originalUrl, 'status=', proxyRes.statusCode);
  },
  onError: (err: any, req: any, res: any) => {
    console.error('[PROXY ERROR]', req.method, req.originalUrl, err?.message || err);
    try { res.status(502).send('Proxy error'); } catch (e) {}
  }
};

app.use('/api', createProxyMiddleware(apiProxyOptions as any));

/**
 * WebSocket Proxy
 */
app.use(
  '/ws-chat',
  createProxyMiddleware({
    target: backendUrl,
    changeOrigin: true,
    ws: true,
    secure: false,
  })
);

/**
 * Static Files
 */
app.use(
  express.static(browserDistFolder, {
    maxAge: '1y',
    index: false,
    redirect: false,
  })
);

/**
 * Angular SSR
 */
app.use('/**', (req, res, next) => {
  angularApp
    .handle(req)
    .then((response) =>
      response ? writeResponseToNodeResponse(response, res) : next()
    )
    .catch(next);
});

/**
 * Start Server
 */
if (isMainModule(import.meta.url)) {
  const port = process.env['PORT'] || 4000;

  app.listen(port, () => {
    console.log(
      `Node Express server listening on http://localhost:${port}`
    );
  });
}


export const reqHandler = createNodeRequestHandler(app);