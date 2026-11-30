const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../src/geo.js');
const R = require('../src/relatorio.js');

// fórmula independente (a do mapa-padrão do OpenStreetMap) para conferir a projeção
const tileOsm = (lat, lng, z) => { const n = 2 ** z; const r = (lat * Math.PI) / 180; return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)]; };

test('projeção Web Mercator: origem, meridiano e quadros do OpenStreetMap', () => {
  assert.deepEqual(R.mercator(0, 0, 0), [128, 128]);
  assert.deepEqual(R.mercator(0, 180, 1), [512, 256]);
  for (const [lat, lng] of [[-23.5505, -46.6333], [-27.5954, -48.548], [-20.3155, -43.5036], [-23.18, -46.88]]) {
    for (const z of [8, 12, 15]) {
      const [x, y] = R.mercator(lat, lng, z);
      assert.deepEqual([Math.floor(x / 256), Math.floor(y / 256)], tileOsm(lat, lng, z), `${lat},${lng} z${z}`);
    }
  }
});

test('enquadrar: todos os pontos cabem com margem e o zoom é o maior possível', () => {
  const pts = [[-23.55, -46.63], [-23.61, -46.7], [-23.5, -46.58]];
  const w = 720, h = 420, pad = 30;
  const { z, ox, oy } = R.enquadrar(pts, w, h, { pad });
  for (const p of pts) { const [x, y] = R.mercator(p[0], p[1], z); assert.ok(x - ox >= pad - 1 && x - ox <= w - pad + 1 && y - oy >= pad - 1 && y - oy <= h - pad + 1, 'ponto dentro do quadro'); }
  const maior = R.enquadrar(pts, w, h, { pad, zMax: z + 1 });
  assert.equal(maior.z, z, 'um zoom a mais já não caberia');
  // limita ao zoom máximo pedido (ponto único)
  assert.equal(R.enquadrar([[-23.55, -46.63]], w, h, { zMax: 14 }).z, 14);
});

test('mapa estático: círculos viram caminhos, quadros apontam para o OSM e nomes são escapados', () => {
  const html = R.mapaEstatico({ G, esc: G.esc, w: 720, h: 420, zMax: 15,
    circulos: [{ c: [-23.55, -46.63], r: 3, cor: '#14724f', fill: 0.06 }, { c: [-23.55, -46.63], r: 5, cor: '#2a6fb0', dash: '8 5' }],
    pontos: [{ p: [-23.55, -46.63], tipo: 'cand', num: 1, rot: '<img src=x onerror=alert(1)>' }, { p: [-23.56, -46.64], tipo: 'loja', rot: 'Loja "A" & B' }, { p: [-23.54, -46.62], tipo: 'conc', fora: true }, { p: [-23.57, -46.6], tipo: 'bairro', rot: 'Moema' }] });
  assert.match(html, /^<div class="rmapa"/);
  assert.equal((html.match(/<path /g) || []).length, 3); // dois círculos + a barra da escala
  assert.ok((html.match(/https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png/g) || []).length >= 4, 'quadros de fundo');
  assert.ok(!html.includes('<img src=x'), 'rótulo cru não pode entrar como HTML');
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(html.includes('Loja &quot;A&quot; &amp; B'));
  assert.match(html, /© colaboradores do OpenStreetMap/);
  assert.match(html, /\d+ km<\/text>/); // escala
  assert.equal(R.mapaEstatico({ G, esc: G.esc, circulos: [], pontos: [] }), '');
});

test('mapa estático: os quadros cobrem a janela inteira e ficam dentro do mundo', () => {
  const html = R.mapaEstatico({ G, esc: G.esc, w: 720, h: 420, circulos: [{ c: [-23.55, -46.63], r: 5, cor: '#000' }], pontos: [] });
  const quadros = [...html.matchAll(/<img [^>]*src="[^"]*\/(\d+)\/(\d+)\/(\d+)\.png" style="left:(-?[\d.]+)%;top:(-?[\d.]+)%;width:([\d.]+)%;height:([\d.]+)%"/g)];
  assert.ok(quadros.length >= 4);
  const z = Number(quadros[0][1]);
  for (const q of quadros) { assert.equal(Number(q[1]), z); assert.ok(Number(q[2]) >= 0 && Number(q[2]) < 2 ** z); assert.ok(Number(q[3]) >= 0 && Number(q[3]) < 2 ** z); }
  // união dos quadros cobre 0..100% nos dois eixos
  const esq = Math.min(...quadros.map((q) => +q[4])), dir = Math.max(...quadros.map((q) => +q[4] + +q[6])), top = Math.min(...quadros.map((q) => +q[5])), bai = Math.max(...quadros.map((q) => +q[5] + +q[7]));
  assert.ok(esq <= 0 && dir >= 100 && top <= 0 && bai >= 100, `${esq} ${dir} ${top} ${bai}`);
});

test('legenda monta chips e anéis', () => {
  const l = R.legenda([['#14724f', 'loja Mana Poke'], ['#2a6fb0', 'raio de 5 km', 'anel']]);
  assert.match(l, /class="bola" style="background:#14724f"/);
  assert.match(l, /class="anel" style="border-color:#2a6fb0"/);
});
