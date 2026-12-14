// Read base units and cents directly from decimal digits. No floating-point rounding.
function scaled(text, digits, max) {
  if (typeof text !== 'string') return null;
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(text.trim());
  if (!match || (match[2]?.length ?? 0) > digits) return null;
  const value = Number(match[1] + (match[2] ?? '').padEnd(digits, '0'));
  return value > 0 && value <= max ? value : null;
}

export function quantity(text, unit) {
  if (!['g', 'kg', 'ml', 'L', 'un'].includes(unit)) return null;
  return scaled(text, unit === 'kg' || unit === 'L' ? 3 : 0, 100000);
}

export function price(text) {
  return scaled(text, 2, 9999999);
}

// For each remaining need r, try every first pack, then reuse the best suffix.
// Every pack is positive, so the suffix is already known or the target is met.
export function solve(target, packs) {
  if (!Number.isInteger(target) || target < 1 || target > 100000 ||
      !Array.isArray(packs) || packs.length < 2 || packs.length > 5 ||
      Array.from(packs).some(p => !p || !Number.isInteger(p.size) || p.size < 1 || p.size > 100000 ||
                      !Number.isInteger(p.cost) || p.cost < 1 || p.cost > 9999999)) {
    throw new RangeError('Invalid target or pack');
  }
  const costs = new Float64Array(target + 1);
  const sizes = new Int32Array(target + 1);
  const counts = new Int32Array(target + 1);
  const choices = new Uint8Array(target + 1);
  for (let r = 1; r <= target; r++) {
    costs[r] = Infinity;
    for (let i = 0; i < packs.length; i++) {
      const pack = packs[i];
      const rest = Math.max(0, r - pack.size);
      const cost = pack.cost + costs[rest];
      const size = pack.size + sizes[rest];
      const count = counts[rest] + 1;
      if (cost < costs[r] || (cost === costs[r] &&
          (size < sizes[r] || (size === sizes[r] && count < counts[r])))) {
        costs[r] = cost;
        sizes[r] = size;
        counts[r] = count;
        choices[r] = i;
      }
    }
  }

  const recipe = packs.map(() => 0);
  for (let r = target; r > 0;) {
    const i = choices[r];
    recipe[i]++;
    r -= packs[i].size;
  }
  return { cost: costs[target], size: sizes[target], count: counts[target], recipe };
}
