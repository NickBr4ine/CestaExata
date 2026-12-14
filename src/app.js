import { price, quantity, solve } from './solver.js';

const $ = id => document.getElementById(id);
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const money = cents => currency.format(cents / 100);
const number = value => value.toLocaleString('pt-BR', { useGrouping: false });
const modes = {
  weight: { units: ['g', 'kg'], target: '1,5', sizes: ['500', '1'] },
  volume: { units: ['ml', 'L'], target: '1,5', sizes: ['500', '1'] },
  count: { units: ['un'], target: '12', sizes: ['4', '8'] },
};

let mode, units, base, standard, scale;
let drafts = {};

function measure(size) {
  return size >= scale ? `${number(size / scale)} ${standard}` : `${size} ${base}`;
}

function field(id, label, unit) {
  const options = units.map(u => `<option ${u === unit ? 'selected' : ''}>${u}</option>`).join('');
  return `<input id="${id}" inputmode="decimal" autocomplete="off" aria-label="${label}">
    <select id="${id}-unit" aria-label="Unidade de ${label}" ${units.length === 1 ? 'disabled' : ''}>${options}</select>`;
}

function readPacks() {
  return [...$('packs').children].map((_, i) => ({
    size: $('size' + i).value, unit: $('size' + i + '-unit').value, cost: $('cost' + i).value,
  }));
}

function renderPacks(packs) {
  $('packs').innerHTML = packs.map((_, i) => `
    <div class="pack">
      <span class="tag">${'ABCDE'[i]}</span>
      <div class="field">${field('size' + i, 'Tamanho ' + 'ABCDE'[i], packs[i].unit)}</div>
      <label class="field cost">R$<input id="cost${i}" aria-label="Preço ${'ABCDE'[i]}" inputmode="decimal" autocomplete="off"></label>
      ${packs.length > 2 ? `<button data-remove="${i}" aria-label="Remover embalagem ${'ABCDE'[i]}"><svg aria-hidden="true"><use href="#remove"/></svg></button>` : ''}
      <small id="rate${i}"></small>
    </div>`).join('');
  packs.forEach((pack, i) => {
    $('size' + i).value = pack.size;
    $('cost' + i).value = pack.cost;
  });
  $('add').hidden = packs.length === 5;
  update();
}

function selectMode(key) {
  if (mode) {
    drafts[mode] = { target: $('target').value, unit: $('target-unit').value, packs: readPacks() };
  }
  mode = key;
  const config = modes[key];
  units = config.units;
  base = units[0];
  standard = units.at(-1);
  scale = units.length === 1 ? 1 : 1000;
  const draft = drafts[key];
  document.querySelectorAll('[data-mode]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === key));
  });
  $('target-box').innerHTML = field('target', 'Quantidade desejada', draft?.unit ?? standard);
  $('target').value = draft?.target ?? config.target;
  $('limits').textContent = `De 1 ${base} até ${measure(100000)}. ${scale === 1 ? 'Use números inteiros.' : 'Use até 3 casas em ' + standard + ' e inteiros em ' + base + '.'}`;
  renderPacks(draft?.packs ?? config.sizes.map((size, i) => ({
    size, unit: i ? standard : base, cost: i ? '16,50' : '8,90',
  })));
}

function update() {
  const target = quantity($('target').value, $('target-unit').value);
  $('target').setAttribute('aria-invalid', !target);
  const packs = readPacks().map((row, i) => {
    const size = quantity(row.size, row.unit);
    const cost = price(row.cost);
    $('size' + i).setAttribute('aria-invalid', !size);
    $('cost' + i).setAttribute('aria-invalid', !cost);
    const rate = $('rate' + i);
    rate.classList.toggle('error', !size || !cost);
    if (!size) rate.textContent = `Use de 1 ${base} até ${measure(100000)}.`;
    else if (!cost) rate.textContent = 'Use de R$ 0,01 a R$ 99.999,99, sem ponto de milhar.';
    else {
      const cents = cost * scale / size;
      rate.textContent = `${cents < 1 ? 'Menos de ' + money(1) : money(cents)} por ${standard}`;
    }
    return { size, cost };
  });
  if (!target || packs.some(p => !p.cost || !p.size)) {
    $('total').textContent = '—';
    $('units').textContent = 'Cálculo em pausa';
    $('result').textContent = target ? 'Confira o tamanho e o preço das embalagens.' : 'Confira a quantidade desejada.';
    return;
  }
  const result = solve(target, packs);
  $('total').textContent = money(result.cost);
  $('total').classList.toggle('long', result.cost >= 100000);
  $('units').textContent = `${result.count} ${result.count === 1 ? 'embalagem' : 'embalagens'}`;
  const items = result.recipe.map((n, i) => !n ? '' : `
    <li><span class="tag">${'ABCDE'[i]}</span>
      <span>${n} × ${measure(packs[i].size)}</span>
      <b>${money(n * packs[i].cost)}</b>
    </li>`).join('');
  $('result').innerHTML = `<h3>Leve na cesta</h3><ul>${items}</ul>
    <dl>
      <div><dt>Você precisa</dt><dd>${measure(target)}</dd></div>
      <div><dt>Você leva</dt><dd>${measure(result.size)}</dd></div>
      <div class="extra"><dt>Sobra</dt><dd>${result.size === target ? 'Nenhuma' : measure(result.size - target)}</dd></div>
    </dl>`;
}

$('reset-demo').onclick = () => {
  mode = null;
  drafts = {};
  selectMode('weight');
};
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => selectMode(b.dataset.mode));
$('add').onclick = () => {
  const packs = readPacks();
  if (packs.length >= 5) return;
  renderPacks([...packs, { size: '', unit: base, cost: '' }]);
  $('size' + packs.length).focus();
};
$('packs').onclick = event => {
  const button = event.target.closest('button[data-remove]');
  if (!button) return;
  const i = Number(button.dataset.remove);
  renderPacks(readPacks().filter((_, index) => index !== i));
  ($('size' + i) ?? $('add')).focus();
};
document.querySelector('.editor').addEventListener('input', update);
selectMode('weight');
