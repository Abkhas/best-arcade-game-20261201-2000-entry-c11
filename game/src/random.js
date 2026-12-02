// A seeded random source, so the cover freeze is byte-identical every render:
// the same seed always deals the same field, the same shards, the same rocks.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A float in [min, max) from `rand`. */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

/** An integer in [min, max] from `rand`. */
export function int(rand, min, max) {
  return Math.floor(range(rand, min, max + 1));
}

/** One element of `items`, uniformly, from `rand`. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
