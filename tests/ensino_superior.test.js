const test = require('node:test');
const assert = require('node:assert/strict');
global.window = {}; global.MP_DATA = (window.MP_DATA = {});
require('../data/municipios.js');
require('../data/ensino_superior.js');
const E = MP_DATA.ensino_superior;
const cd = E.colunas.indexOf('cd');
const por = (c) => { const r = E.linhas.find((x) => x[cd] === c); return r && Object.fromEntries(E.colunas.map((k, i) => [k, r[i]])); };

test('ensino superior: 345 municípios, todos existem na base de cidades, sem duplicata', () => {
  assert.equal(E.linhas.length, 345);
  const mun = new Set(MP_DATA.municipios.linhas.map((r) => r[0]));
  const vistos = new Set();
  for (const r of E.linhas) { assert.ok(mun.has(r[cd]), r[cd]); assert.ok(!vistos.has(r[cd])); vistos.add(r[cd]); }
});

test('ensino superior: percentuais entre 0 e 100 e matrículas positivas', () => {
  for (const r of E.linhas) {
    const o = Object.fromEntries(E.colunas.map((k, i) => [k, r[i]]));
    assert.ok(o.matriculas > 0);
    for (const k of ['pct_noturno', 'pct_publica', 'pct_18_24']) assert.ok(o[k] >= 0 && o[k] <= 100, `${o.cd} ${k}`);
    assert.ok(o.maiores.length >= 1 && o.maiores.every((x) => x[1] > 0));
  }
});

test('ensino superior: valores conferidos nos microdados do INEP 2024 (Ouro Preto, Viçosa, Santa Rita)', () => {
  assert.equal(por('3146107').matriculas, 7765);
  assert.equal(por('3171303').matriculas, 13038);
  assert.equal(por('3159605').matriculas, 1546);
  assert.equal(por('3159605').pct_publica, 0);
  assert.equal(por('3146107').pct_publica, 100);
});
