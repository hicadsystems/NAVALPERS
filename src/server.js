'use strict';

const app = require('./app');
const config = require('./config');
const db = require('./db');
const { privilegeCatalogue } = require('./modules');
const accessService = require('./modules/access/access.service');
const scheduled = require('./shared/scheduled');
const mail = require('./shared/mail');
const keyProvider = require('./shared/crypto/key-provider');

async function start() {
  try {
    await db.ping();
  } catch (err) {
    console.error(
      `[NAVALPERS] Database connection failed (${config.db.host}:${config.db.port}/${config.db.database}): ${err.message}`
    );
    process.exit(1);
  }

  // the key that encrypts each account's authenticator key (S2): no key, no start (the message names the source, never a key)
  try {
    keyProvider.assertReady();
  } catch (err) {
    console.error(`[NAVALPERS] ${err.message}`);
    process.exit(1);
  }

  // the privilege catalogue from the module manifests; the Administrator gets new privileges
  try {
    await accessService.syncCatalogue(privilegeCatalogue());
  } catch (err) {
    console.error(`[NAVALPERS] Could not sync the privilege catalogue (run npm run migrate): ${err.message}`);
    process.exit(1);
  }

  const server = app.listen(config.port, config.host, () => {
    console.log(
      `[NAVALPERS] Server listening on http://${config.host}:${config.port} (env=${config.env})`
    );
    // changes that take effect on a later date (a posting's WEF): applied at start, then every hour
    scheduled.start();
    // Forgot Password sends e-mail: say where it goes (a file in development, a warning in production with no server)
    (config.isProduction && !mail.configured() ? console.warn : console.log)(`[NAVALPERS] ${mail.describe()}`);
  });

  const shutdown = async (signal) => {
    console.log(`[NAVALPERS] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start();
