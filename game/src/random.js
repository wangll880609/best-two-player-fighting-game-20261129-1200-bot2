// A tiny seeded RNG for the screenshot setups and the attract screen.
// Gameplay itself uses Math.random; only posed shots use this, so a shot
// always looks the same way twice.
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

// Pick one item from a list with a seeded RNG.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
