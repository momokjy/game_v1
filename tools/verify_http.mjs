import { createAppServer } from '../server.mjs';

const TARGET_PATHS = ['/', '/dist/assets.bundle.js', '/dist/art.bundle.js', '/dist/fonts.bundle.js', '/dist/game.bundle.js'];

async function verifyHttp() {
  const server = createAppServer();

  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });

    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Failed to obtain listening port from server');
    }

    const baseUrl = `http://127.0.0.1:${address.port}`;

    for (const route of TARGET_PATHS) {
      const url = `${baseUrl}${route}`;
      const res = await fetch(url);
      if (res.status !== 200) {
        throw new Error(`Expected HTTP 200 for ${route}, got ${res.status}`);
      }
      const body = await res.text();
      if (!body || body.trim().length === 0) {
        throw new Error(`Expected non-empty body for ${route}`);
      }
      console.log(`[verify-http] OK ${route} -> ${res.status} (${body.length} chars)`);
    }

    console.log('[verify-http] All HTTP endpoints verified successfully.');
  } catch (err) {
    console.error('[verify-http] Verification failed:', err?.message || err);
    process.exitCode = 1;
  } finally {
    await new Promise((resolve) => {
      if (server.listening) {
        server.close(() => resolve());
      } else {
        resolve();
      }
    });
  }
}

await verifyHttp();
