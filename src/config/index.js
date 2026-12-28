'use strict';

const path = require('path');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function toPositiveNumber(value, fallback) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

// NODE_ENV as declared; an environment that is not declared counts as production for the session key
const declaredEnv = (process.env.NODE_ENV || '').trim();
const env = declaredEnv || 'development';
const jwtSecret = process.env.JWT_SECRET || '';
// the development fallback key (in the public repository, so never trusted outside development)
const DEV_FALLBACK_SECRET = 'navalpers-local-dev-secret-change-me';
// ALLOW_EMBED=true opens the old embedded-preview allowance (frames from other sites, a cross-site cookie);
// it counts only when NODE_ENV=development is declared as well
const allowEmbed = declaredEnv === 'development' && /^(1|true|yes)$/i.test((process.env.ALLOW_EMBED || '').trim());

/** Why the session key is not strong enough, or null: set, not a placeholder or the fallback, 32 characters or more. */
function weakSecretReason(secret) {
  if (!secret) return 'JWT_SECRET is not set';
  if (secret === DEV_FALLBACK_SECRET || /replace-with|change-this|change-me|placeholder/i.test(secret)) {
    return 'JWT_SECRET is a placeholder or the development key';
  }
  if (secret.length < 32) return 'JWT_SECRET is shorter than 32 characters';
  return null;
}

// The development key is in the public repository: anyone could sign a session with it. The server starts on it
// only when NODE_ENV=development is declared; production, or an environment that is not declared, needs a strong key.
const weakReason = weakSecretReason(jwtSecret);
if (declaredEnv !== 'development' && weakReason) {
  throw new Error(
    `FATAL: ${weakReason}. NODE_ENV is ${declaredEnv ? `"${declaredEnv}"` : 'not set'}, so NAVPERS refuses to start without a strong `
    + 'JWT_SECRET (at least 32 characters, not a placeholder). Make one with: '
    + 'node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))" '
    + 'For local use only, set NODE_ENV=development.'
  );
}

const uploadRoot = process.env.UPLOAD_DIR
  ? path.resolve(ROOT_DIR, process.env.UPLOAD_DIR)
  : path.join(ROOT_DIR, 'storage', 'uploads');

const config = Object.freeze({
  env,
  isProduction: env === 'production',
  isDevelopment: declaredEnv === 'development',
  // the old embedded-preview allowance: development and ALLOW_EMBED=true only
  allowEmbed,
  host: process.env.HOST || '0.0.0.0',
  // proxies trusted to name the client (X-Forwarded-For): the loopback address unless TRUST_PROXY lists others
  trustProxy: (process.env.TRUST_PROXY || 'loopback').split(',').map((v) => v.trim()).filter(Boolean),
  port: toInt(process.env.PORT, 3000),
  rootDir: ROOT_DIR,
  publicDir: path.join(ROOT_DIR, 'public'),

  db: Object.freeze({
    host: process.env.DB_HOST || '127.0.0.1',
    port: toInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'navalpers',
    connectionLimit: toInt(process.env.DB_POOL_LIMIT, 10),
  }),

  jwt: Object.freeze({
    secret: jwtSecret || DEV_FALLBACK_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  }),

  // Session lock: the screen locks after this many minutes without use (decimals allowed, so a
  // test can use a few seconds). The server also locks a session that has made no request for
  // the idle time plus a grace period (a closed or sleeping tab), as a backstop.
  session: Object.freeze({
    idleMinutes: toPositiveNumber(process.env.SESSION_IDLE_MINUTES, 15),
    serverGraceSeconds: toInt(process.env.SESSION_SERVER_GRACE_SECONDS, 120),
  }),

  // Mail (Forgot Password): with no SMTP_HOST, development writes each message to MAIL_DIR instead
  // of sending it, and production logs a warning and sends nothing.
  mail: Object.freeze({
    smtpHost: (process.env.SMTP_HOST || '').trim(),
    smtpPort: toInt(process.env.SMTP_PORT, 587),
    smtpSecure: /^(1|true|yes)$/i.test((process.env.SMTP_SECURE || '').trim()),
    smtpUser: (process.env.SMTP_USER || '').trim(),
    smtpPassword: process.env.SMTP_PASSWORD || '',
    from: (process.env.MAIL_FROM || '').trim() || 'NAVPERS <no-reply@navpers.example>',
    dir: process.env.MAIL_DIR ? path.resolve(ROOT_DIR, process.env.MAIL_DIR) : path.join(ROOT_DIR, 'storage', 'mail'),
  }),

  uploads: Object.freeze({
    rootDir: uploadRoot,
    photosDir: path.join(uploadRoot, 'photos'),
    documentsDir: path.join(uploadRoot, 'documents'),
    maxPhotoBytes: toInt(process.env.MAX_PHOTO_SIZE_MB, 5) * 1024 * 1024,
    maxDocBytes: toInt(process.env.MAX_DOC_SIZE_MB, 15) * 1024 * 1024,
    maxExcelBytes: toInt(process.env.MAX_EXCEL_SIZE_MB, 10) * 1024 * 1024,
  }),

  // Two-step sign-in (S2): the key that encrypts each account's authenticator key comes from the key provider
  // (src/shared/crypto/key-provider.js): SECRETS_KEY_FILE, or SECRETS_KEY_<n> variables; never the database or the
  // repository. Development with neither makes a key file of its own in storage/keys/ (not in git).
  secrets: Object.freeze({
    keyFile: process.env.SECRETS_KEY_FILE ? path.resolve(ROOT_DIR, process.env.SECRETS_KEY_FILE) : '',
    devKeyFile: path.join(ROOT_DIR, 'storage', 'keys', 'secrets-key.json'),
  }),

  // Encrypted backups (S2): npm run backup writes BACKUP_DIR (default storage/backups), keeps BACKUP_KEEP_DAYS days;
  // BACKUP_KEY (64 hex characters, never a SECRETS_KEY) encrypts them, read through the key provider.
  backup: Object.freeze({
    dir: process.env.BACKUP_DIR ? path.resolve(ROOT_DIR, process.env.BACKUP_DIR) : path.join(ROOT_DIR, 'storage', 'backups'),
    keepDays: toInt(process.env.BACKUP_KEEP_DAYS, 14),
  }),

  // Printouts: PDFs made by Chromium from the HTML templates (src/shared/printouts). Settings are read at
  // first use; with no PDF_CHROMIUM_PATH the browser comes from @sparticuz/chromium.
  pdf: Object.freeze({
    chromiumPath: (process.env.PDF_CHROMIUM_PATH || '').trim(),
    tabPoolSize: toInt(process.env.PDF_TAB_POOL_SIZE, 2),
    browserIdleMs: toInt(process.env.PDF_BROWSER_IDLE_MS, 60000),
    browserMaxPages: toInt(process.env.PDF_BROWSER_MAX_PAGES, 300),
    timeoutMs: toInt(process.env.PDF_TIMEOUT_MS, 60000),
    fontWaitMs: toInt(process.env.PDF_FONT_WAIT_MS, 5000),
    maxHtmlMb: toPositiveNumber(process.env.PDF_MAX_HTML_MB, 10),
    tempDir: process.env.PDF_TEMP_DIR ? path.resolve(ROOT_DIR, process.env.PDF_TEMP_DIR) : '',
  }),
});

module.exports = config;
