// Run with: node cache-stampede-demo.mjs
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

export function createProductReader(loadProduct, { coalesce = true, now = Date.now } = {}) {
  const cache = new Map();
  const inFlight = new Map();
  const ttlMs = 30_000;

  function getProduct(key) {
    const hit = cache.get(key);
    if (hit && hit.expiresAt > now()) return Promise.resolve(hit.value);

    const existing = inFlight.get(key);
    if (coalesce && existing) return existing;

    const refresh = Promise.resolve().then(async () => {
      const value = await loadProduct(key);
      cache.set(key, { value, expiresAt: now() + ttlMs });
      return value;
    }).finally(() => {
      if (inFlight.get(key) === refresh) inFlight.delete(key);
    });

    if (coalesce) inFlight.set(key, refresh);
    return refresh;
  }

  return getProduct;
}

async function replay(coalesce) {
  let reads = 0;
  const getProduct = createProductReader(async key => {
    reads += 1;
    await delay(240);
    return { key, title: 'Trail Bottle' };
  }, { coalesce });

  // Start with the entry missing, just as it is after expiry.
  const responses = await Promise.all(Array.from({ length: 12 }, () =>
    getProduct('product:trail-bottle')
  ));
  console.log(`${coalesce ? 'One refresh per key' : 'Uncoordinated'}: ${reads} DB read(s), ${responses.length} responses`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await replay(false);
  await replay(true);
}
