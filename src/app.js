'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const proxyAddr = require('proxy-addr');
const config = require('./config');
const db = require('./db');
const { mountModules } = require('./modules');
const { serviceWorkerSource } = require('./pwa');
const { forbidden } = require('./shared/errors');
const { notFoundHandler, errorHandler } = require('./middleware/error');

const app = express();

// The real client address (req.ip feeds the sign-in throttle and the audit trail). Only the front web server on this
// machine is trusted to say who the client is (X-Forwarded-For): the loopback address, or a Unix socket, which has no
// address. TRUST_PROXY names other proxy addresses when the front server is elsewhere (docs/runbooks/deployment.md).
const trustedProxy = proxyAddr.compile(config.trustProxy);
app.set('trust proxy', (ip, i) => !ip || trustedProxy(ip, i));
app.disable('x-powered-by');

// Never framed by another site: NAVPERS's own PDF preview (public/js/ui/pdf-preview.js) frames pages of this origin
// only. The old embedded-preview allowance is open only with NODE_ENV=development and ALLOW_EMBED=true.
const frameAncestors = config.allowEmbed ? ["'self'", '*'] : ["'self'"];

app.use(
  helmet({
    frameguard: config.allowEmbed ? false : { action: 'sameorigin' },
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameSrc: ["'self'", 'blob:'],
        // PDF.js draws the app's own PDF preview in a worker served from our own origin; the service worker too
        workerSrc: ["'self'"],
        // the installable app: the manifest and the service worker
        manifestSrc: ["'self'"],
        objectSrc: ["'self'", 'blob:'],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors,
      },
    },
  })
);

// Browser features NAVPERS does not use are switched off (Helmet does not set this header)
const PERMISSIONS_POLICY = [
  'camera=()', 'microphone=()', 'geolocation=()', 'payment=()', 'usb=()', 'serial=()', 'bluetooth=()',
  'accelerometer=()', 'gyroscope=()', 'magnetometer=()', 'midi=()', 'display-capture=()', 'screen-wake-lock=()',
].join(', ');
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', PERMISSIONS_POLICY);
  next();
});

// Forged requests: the session cookie is SameSite=Strict, and every request that changes something (POST, PUT, PATCH,
// DELETE) must also carry X-Requested-With: navpers, which public/js/core/api.js adds. A form or a script on another
// site cannot set that header.
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
app.use('/api', (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();
  if (req.get('X-Requested-With') !== 'navpers') {
    return next(forbidden('This request was refused because it did not come from NAVPERS. Reload the page and try again.', 'CSRF'));
  }
  return next();
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Liveness & DB readiness probe
app.get('/api/health', async (_req, res) => {
  try {
    await db.ping();
    res.json({ data: { status: 'ok', database: 'connected' } });
  } catch (_) {
    res.status(503).json({
      error: { code: 'DB_UNAVAILABLE', message: 'Database connection is unavailable.' },
    });
  }
});

// Every module's router, from its manifest (src/modules/<module>/<module>.module.js)
mountModules(app);

// Catch unknown /api/* routes with JSON 404
app.use('/api', notFoundHandler);

// PDF.js (the pdfjs-dist package), served from our own origin for the app's PDF preview
// (public/js/ui/pdf-preview.js): the library and worker, and the fonts a PDF may name without embedding
try {
  const pdfjsDir = path.dirname(require.resolve('pdfjs-dist/package.json'));
  app.use('/vendor/pdfjs/build', express.static(path.join(pdfjsDir, 'build'), { maxAge: config.isProduction ? '1d' : 0 }));
  app.use('/vendor/pdfjs/standard_fonts', express.static(path.join(pdfjsDir, 'standard_fonts'), { maxAge: config.isProduction ? '1d' : 0 }));
} catch (_) {
  console.warn('[NAVALPERS] pdfjs-dist is not installed: run npm install; the PDF preview needs it.');
}

// The service worker, with this deployment's version in it; never cached by the browser's HTTP cache
app.get('/sw.js', (_req, res) => {
  res.set({
    'Content-Type': 'text/javascript; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Service-Worker-Allowed': '/',
  });
  res.send(serviceWorkerSource());
});

// Serve static SPA shell & partials from public/
app.use(
  express.static(config.publicDir, {
    index: 'index.html',
    etag: true,
    maxAge: config.isProduction ? '1h' : 0,
    setHeaders: (res, file) => {
      if (file.endsWith('.webmanifest')) res.type('application/manifest+json');
    },
  })
);

// Friendly root / app routes
app.get('/login', (_req, res) => {
  res.sendFile(path.join(config.publicDir, 'index.html'));
});

app.get('/app', (_req, res) => {
  res.sendFile(path.join(config.publicDir, 'app.html'));
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
