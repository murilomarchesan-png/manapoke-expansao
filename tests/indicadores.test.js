const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {}; global.MP_DATA = (window.MP_DATA = {});
require('../data/municipios.js');
require('../data/indicadores.js');
const I = MP_DATA.indicadores;
const L = I.linhas.map((r) => Object.fromEntries(I.colunas.map((k, i) => [k, r[i]])));
const por = (cd) => L.find((o) => o.cd === cd);
const soma = (pre, k) => L.filter((o) => o.cd.startsWith(pre)).reduce((s, o) => s + (o[k] || 0), 0);

test('indicadores: 1793 municípios, mesmos códigos da base de cidades, sem duplicata', () => {
  assert.equal(L.length, 1793);
  assert.deepEqual(L.map((o) => o.cd).sort(), MP_DATA.municipios.linhas.map((r) => r[0]).sort());
});

test('população do Censo 2010 bate com o total oficial dos estados', () => {
  assert.equal(soma('35', 'pop2010'), 41262199);
  assert.equal(soma('31', 'pop2010'), 19597330);
  assert.equal(soma('42', 'pop2010'), 6248436);
  assert.deepEqual(L.filter((o) => o.pop2010 == null).length, 2); // Pescaria Brava e Balneário Rincão (SC), criados depois de 2010
});

test('PIB 2022 soma o PIB dos estados (IBGE, mil reais)', () => {
  const bi = (pre) => Math.round(soma(pre, 'pib2022') / 1e5) / 10;
  assert.equal(bi('35'), 3130.3); assert.equal(bi('31'), 906.7); assert.equal(bi('42'), 466.3);
});

test('RAIS: percentuais de setor somam até 100 (resto é "outros") e salário positivo', () => {
  const sets = Object.keys(I.setores);
  for (const o of L) {
    if (o.vinculos == null) continue;
    const s = sets.reduce((a, k) => a + (o[k] || 0), 0);
    assert.ok(s <= 102, `${o.cd} soma ${s}`);
    assert.ok(o.salario > 500 && o.salario < 40000, `${o.cd} salário ${o.salario}`);
  }
});

test('valores conferidos: Santa Rita (indústria forte), Viçosa (educação), Ouro Preto', () => {
  assert.ok(por('3159605').ind >= 40);
  assert.ok(por('3171303').edu >= 20);
  assert.equal(por('3146107').pop2010, 70281);
  assert.ok(por('3146107').hosp > 20);
});

test('CADASTUR: leitos e quartos só onde há hospedagem', () => {
  for (const o of L) { if (!o.hosp) { assert.ok(!o.uh && !o.leitos); } else assert.ok(o.hosp > 0 && o.leitos >= 0); }
});
