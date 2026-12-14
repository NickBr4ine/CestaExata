import test from 'node:test';
import assert from 'node:assert/strict';
import { solve, price, quantity } from 'cesta-exata';

const packs = [{ size: 500, cost: 890 }, { size: 1000, cost: 1650 }];

test('the cheapest checkout mixes packages even if the larger size costs less per kg', () => {
  assert.deepEqual(solve(1500, packs), { cost: 2540, size: 1500, count: 2, recipe: [1, 1] });
  assert.deepEqual(solve(500, packs), { cost: 890, size: 500, count: 1, recipe: [1, 0] });
});

test('ties prefer less surplus, then fewer packages', () => {
  assert.deepEqual(solve(8, [{ size: 10, cost: 20 }, { size: 4, cost: 10 }]).recipe, [0, 2]);
  assert.deepEqual(solve(8, [{ size: 4, cost: 10 }, { size: 8, cost: 20 }]).recipe, [0, 1]);
});

test('decimal separators are accepted and cents convert exactly', () => {
  assert.equal(price('8,90'), 890);
  assert.equal(price(' 0.29 '), 29);
  assert.equal(price('99999,99'), 9999999);
  assert.equal(quantity('1,5', 'kg'), 1500);
  assert.equal(quantity('0.001', 'L'), 1);
  assert.equal(quantity('100', 'L'), 100000);
  for (const unit of ['g', 'ml', 'un']) assert.equal(quantity('100000', unit), 100000);
});

test('non-positive, ambiguous or imprecise input fails without rounding', () => {
  for (const bad of ['', '0', '-1', '3e1', '1.000,00', '0.001', '1,', '100000', ['5'], null]) {
    assert.equal(price(bad), null);
  }
  for (const bad of ['0', '0.0001', '-3', '1,0001', '100.001']) assert.equal(quantity(bad, 'kg'), null);
  assert.equal(quantity('1.1', 'un'), null);
  assert.equal(quantity('42', 'oz'), null);
});

test('the module rejects invalid calls before allocating a table', () => {
  for (const target of [0, -1, 1.5, 100001, Infinity, NaN, '1']) {
    assert.throws(() => solve(target, packs), RangeError);
  }
  for (const bad of [null, [], [packs[0]], [...packs, ...packs, ...packs], Array(2),
    [packs[0], null], [packs[0], { size: 0, cost: 1 }], [packs[0], { size: 1, cost: 10000000 }]]) {
    assert.throws(() => solve(100, bad), RangeError);
  }
});

test('largest possible checkout retains exact integer precision', () => {
  const max = solve(100000, Array(5).fill({ size: 1, cost: 9999999 }));
  assert.equal(max.cost, 999999900000);
  assert.equal(max.count, 100000);
});

test('small cases agree with exhaustive enumeration', () => {
  for (let target = 1; target <= 16; target++) {
    for (let cost = 1; cost <= 9; cost++) {
      const options = [{ size: 2, cost }, { size: 5, cost: 6 }, { size: 8, cost: 9 }];
      const candidates = [];
      for (let a = 0; a <= 8; a++) {
        for (let b = 0; b <= 4; b++) {
          for (let c = 0; c <= 2; c++) {
            const size = 2 * a + 5 * b + 8 * c;
            if (size >= target) candidates.push([cost * a + 6 * b + 9 * c, size, a + b + c]);
          }
        }
      }
      candidates.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
      const answer = solve(target, options);
      assert.deepEqual([answer.cost, answer.size, answer.count], candidates[0]);
      const sum = key => answer.recipe.reduce((total, n, i) => total + n * options[i][key], 0);
      assert.equal(answer.cost, sum('cost'));
      assert.equal(answer.size, sum('size'));
    }
  }
});
