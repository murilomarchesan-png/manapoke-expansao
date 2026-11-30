/* Mana Poke · Expansão — relatórios em PDF (A4) montados no navegador.
   Três relatórios: ponto, cidade e comparativo de candidatas. O PDF é o "Salvar como PDF" da janela de impressão.
   O mapa é desenhado aqui: quadros do OpenStreetMap como <img> e, por cima, um SVG com círculos e pinos.
   Sem o fundo (internet fora), o SVG continua mostrando círculos, lojas e candidatas. Nada é enviado a servidor. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MPRelatorio = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PI = Math.PI;
  const TILE = 256;
  const COR = { verde: '#14724f', az: '#2a6fb0', roxo: '#6a3fb5', lar: '#d9822b', verm: '#b83a2e', cz: '#7a8089' };
  const COR_R = { 3: COR.verde, 5: COR.az };
  const COR_CAND = [COR.roxo, COR.lar, COR.az];
  const urlQuadro = (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;

  /** Web Mercator: lat/lng -> pixel global no zoom z (quadros de 256 px). */
  function mercator(lat, lng, z) {
    const s = TILE * Math.pow(2, z);
    const sen = Math.min(0.9999, Math.max(-0.9999, Math.sin((lat * PI) / 180)));
    return [((lng + 180) / 360) * s, (0.5 - Math.log((1 + sen) / (1 - sen)) / (4 * PI)) * s];
  }

  /** Maior zoom em que todos os pontos cabem num quadro w x h (com margem). Devolve zoom e o canto superior esquerdo em pixel global. */
  function enquadrar(pts, w, h, opt) {
    opt = opt || {};
    const pad = opt.pad == null ? 30 : opt.pad;
    const zMax = opt.zMax || 16;
    let ult = null;
    for (let z = zMax; z >= 3; z -= 0.25) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const p of pts) { const q = mercator(p[0], p[1], z); if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }
      ult = { z, ox: (x0 + x1) / 2 - w / 2, oy: (y0 + y1) / 2 - h / 2 };
      if (x1 - x0 <= w - 2 * pad && y1 - y0 <= h - 2 * pad) return ult;
    }
    return ult;
  }

  const num = (n) => (Math.round(n * 10) / 10).toString();
  const BARRAS = [0.5, 1, 2, 5, 10, 20, 50, 100];

  /**
   * Mapa estático em HTML. opt: { G, esc, w, h, circulos:[{c:[lat,lng], r (km), cor, fill, dash, largura}],
   * pontos:[{p:[lat,lng], tipo:'cand'|'loja'|'conc'|'bairro', rot, num, cor}], extra:[[lat,lng]], zMax, aria }.
   * Os círculos e os pontos entram no enquadramento (a não ser que `fora:true` no ponto).
   */
  function mapaEstatico(opt) {
    const { G, esc } = opt; const w = opt.w || 720, h = opt.h || 420;
    const pts = (opt.extra || []).slice();
    for (const c of opt.circulos || []) if (!c.fora) for (const q of G.circleRing(c.c, c.r, 48)) pts.push([q[1], q[0]]);
    for (const p of opt.pontos || []) if (!p.fora) pts.push(p.p);
    if (!pts.length) return '';
    const { z, ox, oy } = enquadrar(pts, w, h, { zMax: opt.zMax || 16, pad: opt.pad });
    const n = Math.pow(2, z);
    const xy = (lat, lng) => { const q = mercator(lat, lng, z); return [q[0] - ox, q[1] - oy]; };
    // quadros no zoom inteiro de baixo; com zoom fracionário cada quadro aparece um pouco maior (k > 1)
    const zt = Math.floor(z + 1e-9), k = Math.pow(2, z - zt), nt = Math.pow(2, zt), TS = TILE * k;
    const tx0 = Math.floor(ox / TS), tx1 = Math.floor((ox + w) / TS), ty0 = Math.max(0, Math.floor(oy / TS)), ty1 = Math.min(nt - 1, Math.floor((oy + h) / TS));
    let imgs = '';
    for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) {
      const xm = ((tx % nt) + nt) % nt;
      imgs += `<img alt="" decoding="async" src="${urlQuadro(zt, xm, ty)}" style="left:${((tx * TS - ox) / w) * 100}%;top:${((ty * TS - oy) / h) * 100}%;width:${(TS / w) * 100}%;height:${(TS / h) * 100}%">`;
    }
    let svg = '';
    if (opt.celulas) {
      const cl = opt.celulas;
      for (const x of cl.lista) {
        const [x0, y1] = xy(x[0], x[1]); const [x1, y0] = xy(x[2], x[3]);
        if (x1 < -5 || x0 > w + 5 || y1 < -5 || y0 > h + 5) continue;
        svg += `<rect x="${x0.toFixed(1)}" y="${y0.toFixed(1)}" width="${(x1 - x0).toFixed(1)}" height="${(y1 - y0).toFixed(1)}" fill="${cl.rampa[x[5]]}" fill-opacity="${cl.op || 0.6}" stroke="${cl.rampa[x[5]]}" stroke-opacity="${cl.op || 0.6}" stroke-width=".4"/>`;
      }
    }
    for (const c of opt.circulos || []) {
      const d = G.circleRing(c.c, c.r, 120).map((q, i) => { const [x, y] = xy(q[1], q[0]); return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }).join('') + 'Z';
      svg += `<path d="${d}" fill="${c.fill ? c.cor : 'none'}" fill-opacity="${c.fill || 0}" stroke="${c.cor}" stroke-width="${c.largura || 2}"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''}/>`;
    }
    const dentro = (x, y) => x > -30 && x < w + 30 && y > -30 && y < h + 30;
    const ordem = { bairro: 0, conc: 1, loja: 2, polo: 3, cand: 4 };
    const halo = 'paint-order="stroke" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"';
    for (const p of (opt.pontos || []).slice().sort((a, b) => ordem[a.tipo] - ordem[b.tipo])) {
      const [x, y] = xy(p.p[0], p.p[1]); if (!dentro(x, y)) continue;
      const X = x.toFixed(1), Y = y.toFixed(1);
      if (p.tipo === 'conc') svg += `<circle cx="${X}" cy="${Y}" r="3.3" fill="${p.cor || COR.verm}" stroke="#fff" stroke-width="1"/>`;
      else if (p.tipo === 'bairro') svg += `<rect x="${(x - 3.5).toFixed(1)}" y="${(y - 3.5).toFixed(1)}" width="7" height="7" fill="#fff" stroke="${COR.cz}" stroke-width="1.6" transform="rotate(45 ${X} ${Y})"/>${p.rot ? `<text x="${(x + 8).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="10.5" font-style="italic" fill="#3d4642" ${halo}>${esc(p.rot)}</text>` : ''}`;
      else if (p.tipo === 'loja') svg += `<circle cx="${X}" cy="${Y}" r="7" fill="${p.cor || COR.verde}" stroke="#fff" stroke-width="2"/><circle cx="${X}" cy="${Y}" r="2.4" fill="#fff"/>${p.rot ? `<text x="${(x + 10).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="10.5" font-weight="700" fill="#0d4a33" ${halo}>${esc(p.rot)}</text>` : ''}`;
      else if (p.tipo === 'polo') svg += `<circle cx="${X}" cy="${Y}" r="8.5" fill="${p.cor || COR.verm}" stroke="#fff" stroke-width="2"/><text x="${X}" y="${(y + 3.8).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">${esc(p.num == null ? '' : p.num)}</text>${p.rot ? `<text x="${(x + 12).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="10.5" font-weight="700" fill="#222" ${halo}>${esc(p.rot)}</text>` : ''}`;
      else svg += `<circle cx="${X}" cy="${Y}" r="11" fill="${p.cor || COR.roxo}" stroke="#fff" stroke-width="2.4"/><text x="${X}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${esc(p.num == null ? '' : p.num)}</text>${p.rot ? `<text x="${(x + 15).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="11.5" font-weight="700" fill="#222" ${halo}>${esc(p.rot)}</text>` : ''}`;
    }
    // escala (1, 2, 5... km) e crédito do mapa
    const lat0 = pts.reduce((s, q) => s + q[0], 0) / pts.length;
    const mPorPx = (156543.03392 * Math.cos((lat0 * PI) / 180)) / n;
    const km = BARRAS.filter((b) => (b * 1000) / mPorPx <= w / 4).pop() || BARRAS[0];
    const larg = (km * 1000) / mPorPx;
    svg += `<g transform="translate(12 ${h - 14})"><rect x="-4" y="-12" width="${(larg + 46).toFixed(0)}" height="19" rx="3" fill="#fff" fill-opacity=".85"/><path d="M0 -4V3H${larg.toFixed(1)}V-4" fill="none" stroke="#222" stroke-width="1.6"/><text x="${(larg + 6).toFixed(1)}" y="3" font-size="10.5" fill="#222">${num(km)} km</text></g>`;
    svg += `<text x="${w - 6}" y="${h - 6}" text-anchor="end" font-size="9.5" fill="#333" ${halo}>© colaboradores do OpenStreetMap</text>`;
    return `<div class="rmapa" role="img" aria-label="${esc(opt.aria || 'Mapa')}" style="padding-top:${((h / w) * 100).toFixed(3)}%">${imgs}<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none">${svg}</svg></div>`;
  }

  const legenda = (itens) => `<p class="rp-leg">${itens.map(([cor, txt, forma]) => `<span><i class="${forma || 'bola'}" style="${forma === 'anel' ? 'border-color:' : 'background:'}${cor}"></i>${txt}</span>`).join('')}</p>`;

  /* ---------- os relatórios ---------- */
  /** ctx: funções e dados do app (ver relatorio() em app.js). */
  function criar(c) {
    const { G, fmt, esc, badge, veredito, reais, mil } = c;
    const hoje = () => new Date().toLocaleDateString('pt-BR');
    const rs = () => c.radii();
    // páginas fluem em sequência: a capa (quando há) força a quebra; só o começo de cada relatório leva o cabeçalho com a marca
    let pag = { n: 0, capa: true };
    const pagina = (tipo, miolo) => { const i = pag.n++; const cab = pag.capa ? i < 2 : i < 1; return `<section class="rp${pag.capa && i === 0 ? ' rp-capa' : ''}">${cab ? `<header class="rp-cab"><img src="assets/logo-mana-poke.png" alt="Mana Poke" width="88" height="44"><div><b>Relatório de expansão · ${esc(tipo)}</b><span>Gerado em ${hoje()}</span></div></header>` : ''}${miolo}</section>`; };
    const tile = (v, r) => `<div class="tile"><b>${v}</b><span>${r}</span></div>`;
    const lojaRot = (l) => l.nome;

    const FONTES = () => `<div class="caixa rp-fontes"><h3>Fontes, datas e limites</h3>
      <p class="peq">Moradores, domicílios e renda: IBGE, Censo Demográfico 2022 (grade de 500 m). Empregos formais: RAIS 2025 (Ministério do Trabalho). Restaurantes, lanchonetes e academias: CNPJ ativo (Receita Federal, 11/10/2026). Concorrentes: CNPJ ativo de restaurante ou lanchonete cujo nome fantasia indica poke, saudável/fit, açaí ou japonês; quem não tem essas palavras no nome não aparece. Lojas Mana Poke: levantamento de 19/11/2026 conferido no Google Maps (SC em 20/11/2026 e MG em 29/11/2026) e posicionado pelo CNEFE do IBGE; ficha aberta não prova que a loja segue operando. Indicadores da cidade: IBGE (Censo 2010 e 2022, PIB dos Municípios 2022), RAIS 2025, CADASTUR (Ministério do Turismo, 2º tri 2026) e INEP (Censo da Educação Superior 2024); não entram na nota.</p>
      <p class="peq">A nota (0 a 100) é a média ponderada dos componentes disponíveis e mede potencial de demanda e cobertura; <b>não prevê faturamento</b>. O potencial de consumo é renda média do responsável × responsáveis com renda, uma medida de poder de compra, não gasto medido. Distâncias em linha reta. Mapa: © colaboradores do OpenStreetMap.</p>
      <p class="peq mut">Lojas avaliadas: ${c.F().lojas.length} de ${c.F().total}${c.S.cfg.shopping ? '' : ' (lojas de shopping excluídas)'}${c.F().naoAvaliadas.length ? '; sem ponto no mapa e fora dos cálculos: ' + c.F().naoAvaliadas.map((l) => esc(l.nome)).join(', ') : ''}. Pesos da nota usados: ${Object.entries(c.S.cfg.pesos).map(([k, v]) => `${esc(k)} ${v}`).join(' · ')}.</p></div>`;

    // concorrentes de poke dentro de um quadro (para o mapa)
    const concNoMapa = (lat, lng, R) => { const out = []; const dl = (R * 1.6) / 111, dg = (R * 1.6) / 102; for (const x of c.CONC) { if (x.cat !== 'poke' || Math.abs(x.lat - lat) > dl || Math.abs(x.lng - lng) > dg) continue; out.push({ p: [x.lat, x.lng], tipo: 'conc', fora: true }); } return out.slice(0, 400); };
    const lojasPerto = (lat, lng, R) => c.F().lojas.filter((l) => G.haversineKm([lat, lng], [l.lat, l.lng]) <= R * 2.1);
    const nomeBairro = (p) => { const b = c.bairroDe(p.lat, p.lng); return c.bairroLinha(b); };

    function tabelaNotas(lista, R) {
      // componentes da nota, uma linha por candidata (lista de pontos) e um raio
      if (!lista.length) return '';
      const base = c.analisar(lista[0], R).n.componentes;
      const head = base.map((k) => `<th>${esc(k.rotulo)}<br><span class="mut">peso ${k.peso}</span></th>`).join('');
      const fundo = (v) => (v == null ? '#f1f3f2' : v >= 60 ? '#d8f0e4' : v >= 40 ? '#faedc8' : '#f7d9d4');
      const linhas = lista.map((p) => { const a = c.analisar(p, R); return `<tr><td>${esc(p.nome)}</td><td>${badge(a.n.nota, a.n.parcial)}</td>${a.n.componentes.map((k) => `<td style="background:${fundo(k.disponivel ? k.valor : null)}">${k.disponivel ? fmt(k.valor) : '—'}</td>`).join('')}</tr>`; }).join('');
      return `<table class="cmp comps"><thead><tr><th>Ponto</th><th>Nota</th>${head}</tr></thead><tbody>${linhas}</tbody></table>
        <p class="mut peq">Cada fator vai de 0 a 100 (verde 60+, amarelo 40 a 59, vermelho abaixo de 40) e compara o ponto com os demais pontos urbanos da área coberta; “—” = sem dado (o peso é redistribuído e a nota fica parcial *).</p>`;
    }

    /* ---------- peças visuais (SVG/HTML simples, sem biblioteca) ---------- */
    const cor3 = (v) => (v == null ? '#9aa3a0' : v >= 60 ? '#1f9d6a' : v >= 40 ? '#e0a21c' : '#d4503f');
    const anel = (n, parcial, sub, extra) => { const v = n == null ? 0 : Math.max(0, Math.min(100, n)); const C = 2 * PI * 42;
      return `<div class="rp-anel"><svg viewBox="0 0 100 100" role="img" aria-label="Nota ${n == null ? 'sem dado' : Math.round(n) + ' de 100'}"><circle cx="50" cy="50" r="42" fill="none" stroke="#e3e9e5" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="${cor3(n)}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${((C * v) / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="55" text-anchor="middle" font-size="27" font-weight="800" fill="#12201a">${n == null ? '—' : Math.round(n) + (parcial ? '*' : '')}</text><text x="50" y="69" text-anchor="middle" font-size="8.5" fill="#667">de 100</text></svg><div><b>${sub}</b>${extra ? `<span>${extra}</span>` : ''}</div></div>`; };
    const barra = (v, cor, max) => `<span class="rp-bar"><i style="width:${Math.max(1.5, Math.min(100, ((v || 0) / (max || 100)) * 100)).toFixed(1)}%;background:${cor}"></i></span>`;
    const cartao = (v, r, cls) => `<div class="rp-k${cls ? ' ' + cls : ''}"><b>${v}</b><span>${r}</span></div>`;
    const titulo = (n, t, sub) => `<h2 class="rp-h"><span>${n}</span>${t}</h2>${sub ? `<p class="rp-ls">${sub}</p>` : ''}`;
    const RAMPA = { renda: ['#eaf2fb', '#cadff4', '#9ec3ea', '#6a9fd8', '#2f6fb5'], gente: ['#fdf1de', '#fbdaa9', '#f6b46a', '#ee8a3a', '#d4561f'] };
    let pgN = 0;
    const pg = (tipo, miolo) => { const i = pgN++; const cab = i === 0; return `<section class="rp${i ? ' rp-p' : ''}">${cab ? `<header class="rp-cab"><img src="assets/logo-mana-poke.png" alt="Mana Poke" width="88" height="44"><div><b>Relatório de expansão · ${esc(tipo)}</b><span>Gerado em ${hoje()}</span></div></header>` : ''}${miolo}</section>`; };

    /** Células da grade de 500 m ao redor de um ponto, já classificadas em 5 faixas (quintis dos valores visíveis). */
    function celulasDe(lat, lng, Rkm, metrica) {
      const g = c.grid; if (!g) return null;
      const col = {}; g.colunas.forEach((n, i) => (col[n] = i));
      const dl = Rkm / 111.195, dg = Rkm / (111.195 * Math.cos((lat * PI) / 180));
      const lista = [];
      for (const r of g.celulas) {
        const la = g.lat0 + r[col.j] * g.dlat, ln = g.lng0 + r[col.i] * g.dlng;
        if (la + g.dlat < lat - dl || la > lat + dl || ln + g.dlng < lng - dg || ln > lng + dg) continue;
        const v = metrica === 'renda' ? (r[col.dom_com_renda] > 0 ? r[col.renda_media_x_dom] / r[col.dom_com_renda] : 0) : r[col.pop] + 0.5 * r[col.empregos];
        if (v > 0) lista.push([la, ln, la + g.dlat, ln + g.dlng, v]);
      }
      if (lista.length < 5) return null;
      const ord = lista.map((x) => x[4]).sort((a, b) => a - b);
      const cortes = [0.2, 0.4, 0.6, 0.8].map((q) => ord[Math.floor(q * ord.length)]);
      for (const x of lista) x[5] = cortes.filter((k) => x[4] > k).length;
      return { lista, rampa: RAMPA[metrica === 'renda' ? 'renda' : 'gente'], op: 0.62 };
    }
    const escalaLeg = (rampa, a, b) => `<div class="rp-esc"><span>${a}</span>${rampa.map((k) => `<i style="background:${k}"></i>`).join('')}<span>${b}</span></div>`;

    /** Pontos fortes e de atenção em frases curtas, tiradas dos componentes da nota e da concorrência. */
    function leitura(p, R0) {
      const a = c.analisar(p, R0); const n = a.n; const cc = c.concPerto(p.lat, p.lng, R0);
      const comp = {}; n.componentes.forEach((k) => (comp[k.chave] = k));
      const f = [], t = []; const mp = a.r.mais_proxima;
      const V = (k) => (comp[k] && comp[k].disponivel ? comp[k].valor : null);
      const add = (lista, peso, txt) => lista.push([peso, txt]);
      if (V('renda') != null) { if (V('renda') >= 70) add(f, V('renda'), `Renda dos moradores acima da de ${fmt(V('renda'))}% da área coberta`); else if (V('renda') <= 40) add(t, 100 - V('renda'), `Renda média baixa para o produto: só ${fmt(V('renda'))}% da área coberta tem renda menor`); }
      if (V('populacao') != null) { if (V('populacao') >= 70) add(f, V('populacao'), `Muita gente em volta: mais moradores que ${fmt(V('populacao'))}% dos pontos urbanos`); else if (V('populacao') <= 40) add(t, 100 - V('populacao'), 'Poucos moradores no raio comparado a outros pontos'); }
      if (V('comercio') != null) { if (V('comercio') >= 70) add(f, V('comercio'), 'Forte vida comercial e de emprego formal por perto (RAIS)'); else if (V('comercio') <= 40) add(t, 100 - V('comercio'), 'Pouco emprego formal e comércio por perto: movimento de dia tende a ser menor'); }
      if (V('saudavel') != null) { if (V('saudavel') >= 70) add(f, V('saudavel'), 'Estilo de vida ativo na região (muitas academias)'); else if (V('saudavel') <= 40) add(t, 100 - V('saudavel'), 'Poucas academias: público saudável menos evidente'); }
      if (V('nova_area') != null) { const pn = a.r.pct_nova; if (pn >= 60) add(f, 80 + pn / 10, `${fmt(pn)}% da área ainda não é atendida por loja Mana Poke`); else if (pn < 30 && !p._loja) add(t, 120, `Só ${fmt(pn)}% de área nova${mp ? `: tende a dividir clientes com ${esc(mp.nome)} (${fmt(mp.d, 1)} km)` : ''}`); }
      if (cc.poke === 0) add(f, 85, `Nenhum concorrente de poke (CNPJ) a ${R0} km`); else if (cc.poke >= 6) add(t, 90, `${fmt(cc.poke)} concorrentes de poke no raio de ${R0} km: pense no diferencial`);
      if (p.imovel == null && !p._loja) add(t, 30, 'Imóvel ainda não avaliado: a nota é parcial');
      if (p.precisao && p.precisao !== 'pino_manual' && p.precisao !== 'coordenada' && !p._loja) add(t, 35, 'Ponto aproximado: arraste o pino até o imóvel e gere de novo');
      if (a.agg.cobertura < 0.9) add(t, 95, a.agg.cobertura < 0.5 ? 'Fora da área com dados de demanda: sem nota' : `Só ${fmt(a.agg.cobertura * 100)}% do círculo tem dados de demanda`);
      const top = (l) => l.sort((x, y) => y[0] - x[0]).slice(0, 4).map((x) => x[1]);
      const fortes = top(f), atencao = top(t);
      // recomendação curta
      const nota = n.nota; const fraco = n.componentes.filter((k) => k.disponivel).sort((x, y) => x.valor - y.valor)[0];
      let rec;
      if (nota == null) rec = 'Este ponto está fora da área com dados de demanda; a ferramenta só mostrou a geometria. Avalie no local.';
      else if (nota >= 60) rec = `Potencial alto pelos dados públicos${a.r.pct_nova >= 50 ? ', com boa parte da área ainda sem loja Mana Poke' : ''}. Antes de decidir, visite o ponto, confirme o imóvel e o aluguel e conte o movimento no almoço e no jantar.`;
      else if (nota >= 40) rec = `Potencial médio${fraco ? `: o ponto mais fraco é "${fraco.rotulo.toLowerCase()}"` : ''}. Compare com as outras candidatas e visite antes de avançar.`;
      else rec = `Potencial baixo pelos dados públicos${fraco ? ` (o que mais pesa: "${fraco.rotulo.toLowerCase()}")` : ''}. Só avance se houver um motivo local forte, como um imóvel excelente.`;
      return { fortes, atencao, rec, a, cc };
    }

    /** "Melhores localidades" da cidade: os maiores bairros, com nota calculada no centro de cada um. */
    function localidades(m, R0, extra) {
      const bs = c.bairrosDaCidade(m).filter((x) => x.lat != null && x.pop > 0);
      const so1 = bs.length === 1 && c.norm(bs[0].bairro) === m.key;
      if (!bs.length || so1) return [];
      return bs.slice(0, 12).map((x) => { const q = { id: 'bairro:' + m.cd + ':' + x.bairro, nome: x.bairro, lat: x.lat, lng: x.lng, imovel: null }; const a = c.analisar(q, R0); const cc = c.concPerto(x.lat, x.lng, R0);
        return { q, a, nota: a.n.nota, parcial: a.n.parcial, pop: x.pop, renda: x.renda, emp: x.empregos, poke: cc.poke, nova: a.r.pct_nova, perto: c.textoPerto(x, m) }; })
        .filter((x) => x.nota != null).sort((x, y) => y.nota - x.nota).slice(0, 8).map((x) => Object.assign(x, { eu: extra && extra === x.q.nome }));
    }
    function blocoLocalidades(m, R0, p, tit) {
      const L = localidades(m, R0, null);
      if (!L.length) return `<div class="rp-box"><h3>${tit || 'Melhores localidades'}</h3><p class="mut peq">A base de endereços só distingue um bairro nesta cidade; não dá para ranquear localidades sem inventar.</p></div>`;
      const mapa = mapaEstatico({ G, esc, w: 720, h: 330, zMax: 14, aria: `Mapa das melhores localidades de ${m.nome}`,
        pontos: [...L.map((x, i) => ({ p: [x.q.lat, x.q.lng], tipo: 'cand', num: i + 1, cor: cor3(x.nota) })), ...(p ? [{ p: [p.lat, p.lng], tipo: 'polo', num: '★', cor: COR.lar, rot: 'este ponto' }] : [])] });
      const max = Math.max(...L.map((x) => x.nota), 1);
      const linhas = L.map((x, i) => `<div class="rp-l"><span class="pinx" style="background:${cor3(x.nota)}">${i + 1}</span><div class="rp-ln"><b>${esc(x.q.nome)}</b><small>${fmt(x.pop)} moradores${x.renda ? ' · renda R$ ' + fmt(x.renda) : ''} · ${fmt(x.poke)} poke (CNPJ) · ${fmt(x.nova)}% área nova</small></div>${barra(x.nota, cor3(x.nota), max)}<em>${Math.round(x.nota)}</em></div>`).join('');
      return `<div class="rp-box"><h3>${tit || 'Melhores localidades'} <small>nota de ${R0} km calculada no centro de cada bairro</small></h3>${mapa}<div class="rp-lista">${linhas}</div>
        <p class="mut peq">Bairros com mais moradores (grade de 500 m do Censo 2022; o bairro vem dos endereços mais próximos). A nota usa os mesmos componentes dos pontos, sem a viabilidade do imóvel; é uma pista de onde olhar, não uma recomendação de endereço.</p></div>`;
    }

    /** Indicadores da cidade como cartões (crescimento, PIB, salário, ensino superior, turismo) e posição nos rankings. */
    function blocoCidadeVisual(m) {
      const I = c.indicadoresDe(m); const S2 = c.superiorDe(m); const o = I && I.o;
      const rk = (r) => (r ? `<small>${r.pos}º de ${fmt(r.n)}</small>` : '');
      const sinal = (x) => (x >= 0 ? '+' : '−') + fmt(Math.abs(x), 1) + '%';
      const t = [];
      if (o) {
        if (o.cresc != null) t.push(cartao(sinal(o.cresc), `crescimento da população 2010→2022 (${sinal(o.cresc_aa)} ao ano) ${rk(I.rk.cresc_aa)}`));
        if (o.pibpc != null) t.push(cartao('R$ ' + fmt(o.pibpc), `PIB por morador (2022) ${rk(I.rk.pibpc)}`));
        if (o.salario != null) t.push(cartao('R$ ' + fmt(o.salario), `salário médio no emprego formal (RAIS 2025) ${rk(I.rk.salario)}`));
        if (o.hosp != null) t.push(cartao(fmt(o.hosp || 0), `meios de hospedagem cadastrados${o.leitos ? ` · ${fmt(o.leitos)} leitos` : ''}`));
      }
      if (S2) t.push(cartao(fmt(S2.matriculas), `matrículas no ensino superior presencial (${S2.pct_noturno}% à noite)`));
      else if (c.superiorDe) t.push(cartao('0', 'matrículas no ensino superior presencial'));
      const setores = o ? ['agro', 'ind', 'constr', 'com', 'transp', 'aloj', 'esc', 'pub', 'edu', 'saude'].map((k) => [I.setores[k], o[k]]).filter((x) => x[1] != null && x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5) : [];
      const gSet = setores.length ? `<div class="rp-set"><h4>Onde estão os empregos formais</h4>${setores.map(([nm, v]) => `<div class="rp-l2"><span>${esc(nm)}</span>${barra(v, '#2a6fb0', Math.max(...setores.map((x) => x[1])))}<em>${v}%</em></div>`).join('')}</div>` : '';
      return `<div class="rp-box"><h3>A cidade em números · ${esc(m.nome)}</h3>
        <div class="rp-ranks">${[['população', m.rkPop], ['renda do responsável', m.rkRenda], ['potencial de consumo', m.rkCons], ['empregos formais', m.rkEmp]].map(([r, v]) => `<div><b>${v || '—'}º</b><span>${r}</span>${barra(v ? 100 - (100 * (v - 1)) / Math.max(1, c.MUN.n - 1) : 0, '#14724f')}</div>`).join('')}<div><b>${m.indice == null ? '—' : Math.round(m.indice)}</b><span>índice da cidade (0 a 100)</span>${barra(m.indice || 0, '#14724f')}</div></div>
        ${t.length ? `<div class="rp-kk">${t.join('')}</div>` : ''}${gSet}
        <p class="mut peq">Posições entre ${fmt(c.MUN.n)} cidades de SP, SC e MG. Fontes: IBGE (Censo 2010 e 2022, PIB dos Municípios 2022), RAIS 2025, CADASTUR (2º tri 2026) e INEP 2024. Só informação: não entram na nota.</p></div>`;
    }

    /* ===== 1. ponto ===== */
    function ponto(p) {
      pgN = 0;
      const R = rs(); const R0 = R[0]; const RM = Math.max(...R); const eLoja = !!p._loja; const m = c.cidadeDe(p.lat, p.lng);
      const L = leitura(p, R0); const a0 = L.a; const ok = a0.agg.cobertura >= 0.5;
      const num = eLoja ? 'L' : (c.S.cand.indexOf(p) + 1) || '•';
      const outras = (l) => l.filter((x) => !p._loja || x.id !== p._loja.id);
      const circ = R.map((r) => ({ c: [p.lat, p.lng], r, cor: COR_R[r] || COR.verde, fill: 0, largura: 2.6, dash: R.length > 1 && r === RM ? '8 5' : null }));
      const lojasP = outras(lojasPerto(p.lat, p.lng, RM)).map((l) => ({ p: [l.lat, l.lng], tipo: 'loja', rot: lojaRot(l), fora: true }));
      const aqui = { p: [p.lat, p.lng], tipo: 'cand', num, cor: COR.lar };
      const vizinhos = c.CONC.filter((x) => x.cat === 'poke').map((x) => Object.assign({ d: G.haversineKm([p.lat, p.lng], [x.lat, x.lng]) }, x)).filter((x) => x.d <= RM * 1.3).sort((x, y) => x.d - y.d);
      const pk = (r) => c.concPerto(p.lat, p.lng, r).poke;

      /* p1: capa */
      const aneis = R.map((r) => { const a = c.analisar(p, r); return anel(a.n.nota, a.n.parcial, `Raio de ${r} km`, `${veredito(a.n.nota)}${a.n.parcial ? ' · nota parcial' : ''}`); }).join('');
      const ag = a0.agg;
      const kp = ok ? [cartao(mil(ag.pop), `moradores em ${R0} km`), cartao(mil(ag.empregos), `empregos formais em ${R0} km`), cartao(ag.renda_media_resp == null ? '—' : 'R$ ' + fmt(ag.renda_media_resp), 'renda média do responsável'), cartao(fmt(pk(R0)), `concorrentes de poke em ${R0} km (CNPJ)`), cartao(fmt(a0.r.pct_nova) + '%', 'área nova, sem loja Mana Poke')] : [];
      const lista = (arr, vazio) => `<ul>${(arr.length ? arr : [vazio]).map((x) => `<li>${x}</li>`).join('')}</ul>`;
      const miniMapa = mapaEstatico({ G, esc, w: 360, h: 270, zMax: 15, aria: 'Mapa do ponto, lojas Mana Poke e raios', circulos: circ, pontos: [...lojasP, aqui] });
      const p1 = `<div class="rp-topo"><div class="rp-tit"><h1>${esc(p.nome)}</h1><p class="rp-sub"><b>${esc(nomeBairro(p))}</b> · ${esc(p.referencia || '')}</p><p class="rp-sub mut">${eLoja ? 'Loja da rede · ' : ''}${R.map((r) => r + ' km').join(' e ')} de raio · ${fmt(p.lat, 5)}, ${fmt(p.lng, 5)}${p.precisao ? ' · ' + esc(c.ROT_P[p.precisao] || '') : ''}</p></div><div class="rp-aneis">${aneis}</div></div>
        <p class="rp-resumo">${esc(a0.n.nota == null ? 'Sem nota para este ponto.' : `Nota ${Math.round(a0.n.nota)} de 100 no raio de ${R0} km${R.length > 1 ? ` e ${Math.round(c.analisar(p, R[1]).n.nota)} no de ${R[1]} km` : ''}.`)} ${a0.r.mais_proxima ? `A loja Mana Poke mais próxima fica a ${fmt(a0.r.mais_proxima.d, 1)} km (${a0.r.mais_proxima.nome}).` : 'Nenhuma loja Mana Poke avaliada por perto.'}</p>
        ${kp.length ? `<div class="rp-kk">${kp.join('')}</div>` : ''}
        <div class="rp-duas"><div class="rp-fp"><h3>Pontos fortes</h3>${lista(L.fortes, 'Nenhum destaque forte nos dados públicos.')}</div><div class="rp-at"><h3>Pontos de atenção</h3>${lista(L.atencao, 'Nenhum ponto crítico nos dados públicos.')}</div></div>
        <div class="rp-duas g4"><div class="rp-box"><h3>Nota por fator <small>${R0} km</small></h3>${a0.n.componentes.map((k) => `<div class="rp-l2"><span>${esc(k.rotulo.replace(/\s*\(.*\)/, ''))}</span>${k.disponivel ? barra(k.valor, cor3(k.valor)) : '<span class="rp-bar off"></span>'}<em>${k.disponivel ? fmt(k.valor) : '—'}</em></div>`).join('')}</div><div>${miniMapa}</div></div>
        <div class="rp-rec"><h3>Recomendação</h3><p>${esc(L.rec)} A nota (0 a 100) mede potencial de demanda e cobertura; <b>não é previsão de faturamento</b>.</p></div>
        ${m ? `<div class="rp-pos"><b>${esc(m.nome)}</b> é a ${m.rkPop}ª maior cidade e a ${m.rkCons || '—'}ª em potencial de consumo entre ${fmt(c.MUN.n)} cidades de SP, SC e MG.</div>` : ''}
        <p class="rp-peq">Estimativa baseada em dados públicos (IBGE, RAIS, Receita Federal, OpenStreetMap). Fontes, datas e limites no fim do relatório.</p>`;
      let h = pg(eLoja ? 'loja' : 'ponto', p1);

      const sob = R.map((r) => { const a = c.analisar(p, r); return `<div class="rp-sob"><b>Raio de ${r} km</b><div class="barra2"><i class="nova" style="width:${Math.max(0, Math.min(100, a.r.pct_nova))}%"></i><i class="cob" style="width:${Math.max(0, Math.min(100, a.r.pct_coberta))}%"></i></div><div class="dupla"><span><b style="color:#1f9d6a">${fmt(a.r.pct_nova)}%</b> área nova (${fmt(a.r.area_nova_km2, 1)} km²)</span><span><b>${fmt(a.r.pct_coberta)}%</b> já coberta (${fmt(a.r.area_coberta_km2, 1)} km²)</span></div><small>${a.r.lojas_dentro.length ? 'Lojas dentro: ' + a.r.lojas_dentro.map((x) => esc(x.nome) + ' ' + fmt(x.d, 1) + ' km').join(', ') : 'Nenhuma loja Mana Poke dentro do raio.'}</small></div>`; }).join('');
      /* p2: mapa de renda + concorrência */
      const cel = ok ? celulasDe(p.lat, p.lng, RM * 1.35, 'renda') : null;
      const mapa = mapaEstatico({ G, esc, w: 720, h: 540, zMax: 15, aria: 'Mapa de renda por quadra, concorrentes de poke e lojas Mana Poke', celulas: cel, circulos: circ,
        pontos: [...vizinhos.map((x) => ({ p: [x.lat, x.lng], tipo: 'conc', fora: true })), ...lojasP, ...vizinhos.slice(0, 5).map((x, i) => ({ p: [x.lat, x.lng], tipo: 'polo', num: i + 1, cor: COR.verm, fora: true })), aqui] });
      const prox = vizinhos.slice(0, 5).map((x, i) => `<div class="rp-l2"><span class="pinx" style="background:${COR.verm}">${i + 1}</span><span>${esc(x.nome)}</span><em>${x.d < 1 ? Math.round(x.d * 1000) + ' m' : fmt(x.d, 1) + ' km'}</em></div>`).join('');
      h += pg('ponto', `${titulo(1, 'Mapa da região', 'Renda média do responsável por quadra de 500 m, concorrentes de poke e lojas Mana Poke')}${mapa}
        <div class="rp-mapleg"><div>${cel ? `<b>Renda média do responsável</b>${escalaLeg(cel.rampa, 'menor', 'maior')}<small>faixas calculadas entre as quadras deste mapa</small>` : '<small>Sem dado de renda por quadra neste ponto.</small>'}</div>
        <div>${legenda([[COR.lar, eLoja ? 'este ponto (loja)' : 'este ponto'], [COR.verde, 'loja Mana Poke'], [COR.verm, 'concorrente de poke (CNPJ ativo)'], ...R.map((r) => [COR_R[r] || COR.verde, `raio de ${r} km`, 'anel'])])}</div>
        <div><b>Concorrentes de poke mais próximos</b>${prox || '<small>nenhum no raio</small>'}</div></div>
        <h3 class="rp-h3">Sobreposição com as lojas Mana Poke atuais</h3>${sob}`);

      /* p3: fatores da nota (uma barra por raio) + sobreposição */
      const base = c.analisar(p, R0).n.componentes;
      const fatores = base.map((k, i) => `<div class="rp-f"><div class="rp-fc"><b>${esc(k.rotulo)}</b><small>peso ${k.peso}</small></div>${R.map((r) => { const kk = c.analisar(p, r).n.componentes[i]; return `<div class="rp-fb"><i class="rp-tag" style="background:${COR_R[r]}">${r} km</i>${kk.disponivel ? barra(kk.valor, cor3(kk.valor)) : '<span class="rp-bar off"></span>'}<em>${kk.disponivel ? fmt(kk.valor) : '—'}</em></div>`; }).join('')}<small class="rp-fd">${esc(k.fonte)}</small></div>`).join('');
      h += pg('ponto', `${titulo(2, 'Como a nota foi calculada', 'Cada fator vai de 0 a 100 e compara o ponto com os demais pontos urbanos da área coberta')}<div class="rp-fat">${fatores}</div>
        <p class="rp-peq">Verde = 60 ou mais (potencial alto) · amarelo = 40 a 59 (médio) · vermelho = abaixo de 40 (baixo). A nota final é a média ponderada dos fatores disponíveis (pesos em Ajustes); “—” = sem dado, e o peso é redistribuído. Mede potencial de demanda e cobertura, não faturamento.</p>`);

      /* p4: fluxo de pessoas e público */
      const celG = ok ? celulasDe(p.lat, p.lng, RM * 1.35, 'gente') : null;
      let polos = [];
      if (celG) polos = celG.lista.filter((x) => G.haversineKm([p.lat, p.lng], [(x[0] + x[2]) / 2, (x[1] + x[3]) / 2]) <= RM).sort((x, y) => y[4] - x[4]).slice(0, 12).reduce((acc, x) => { const ct = [(x[0] + x[2]) / 2, (x[1] + x[3]) / 2]; if (acc.every((y) => G.haversineKm(y.p, ct) > 0.9) && acc.length < 4) acc.push({ p: ct, v: x[4] }); return acc; }, []);
      const mFl = ok ? mapaEstatico({ G, esc, w: 720, h: 400, zMax: 15, aria: 'Mapa da circulação estimada de pessoas', celulas: celG, circulos: circ.map((x) => Object.assign({}, x, { dash: x.dash })),
        pontos: [...polos.map((x, i) => ({ p: x.p, tipo: 'polo', num: i + 1, cor: '#b3420f', fora: true })), ...lojasP.map((x) => Object.assign({}, x, { rot: null })), aqui] }) : '';
      const faixas = [0.5, 1, 2, 3, 5].filter((r) => r <= RM + 0.01); const ac = faixas.map((r) => c.agregar(p.lat, p.lng, r));
      const bandas = faixas.map((r, i) => ({ de: i ? faixas[i - 1] : 0, ate: r, pop: ac[i].pop - (i ? ac[i - 1].pop : 0), emp: ac[i].empregos - (i ? ac[i - 1].empregos : 0) }));
      const mxB = Math.max(...bandas.map((b) => b.pop + 0.5 * b.emp), 1);
      const graf = bandas.map((b) => `<div class="rp-b"><span>${b.de ? fmt(b.de, 1).replace(',0', '') : '0'}–${fmt(b.ate, 1).replace(',0', '')} km</span><div class="rp-st"><i style="width:${(b.pop / mxB) * 100}%;background:#2a6fb0"></i><i style="width:${((0.5 * b.emp) / mxB) * 100}%;background:#ee8a3a"></i></div><em>${mil(b.pop)} + ${mil(b.emp)}</em></div>`).join('');
      const efet = ag.pop + 0.5 * ag.empregos; const pMor = efet ? (100 * ag.pop) / efet : 0;
      const donut = (() => { const C = 2 * PI * 38; return `<svg viewBox="0 0 100 100" class="rp-don"><circle cx="50" cy="50" r="38" fill="none" stroke="#ee8a3a" stroke-width="16"/><circle cx="50" cy="50" r="38" fill="none" stroke="#2a6fb0" stroke-width="16" stroke-dasharray="${((C * pMor) / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="47" text-anchor="middle" font-size="15" font-weight="800" fill="#12201a">${mil(efet)}</text><text x="50" y="59" text-anchor="middle" font-size="7" fill="#667">pessoas no dia</text></svg>`; })();
      h += pg('ponto', `${titulo(4, 'Fluxo de pessoas na região', 'Estimativa por dados públicos: moradores + metade dos trabalhadores formais, por quadra de 500 m')}
        ${ok ? `${mFl}<div class="rp-mapleg"><div><b>Presença de pessoas ao longo do dia</b>${escalaLeg(celG.rampa, 'menor', 'maior')}<small>moradores + 0,5 × empregos formais</small></div><div>${legenda([[COR.lar, 'este ponto'], ['#b3420f', 'maiores concentrações do raio'], [COR.verde, 'loja Mana Poke']])}</div><div>${polos.length ? `<b>Maiores concentrações</b>${polos.map((x, i) => `<div class="rp-l2"><span class="pinx" style="background:#b3420f">${i + 1}</span><span>${esc(c.bairroLinha(c.bairroDe(x.p[0], x.p[1])))}</span><em>${fmt(G.haversineKm([p.lat, p.lng], x.p), 1)} km</em></div>`).join('')}` : ''}</div></div>
        <div class="rp-duas g4"><div class="rp-box"><h3>Quem está por perto <small>raio de ${R0} km</small></h3><div class="rp-donw">${donut}<div class="rp-dl"><p><i style="background:#2a6fb0"></i><b>${fmt(ag.pop)}</b> moradores</p><p><i style="background:#ee8a3a"></i><b>${fmt(ag.empregos)}</b> empregos formais <small>(contam 0,5)</small></p><p class="mut peq">${fmt(ag.densidade_km2)} moradores por km²</p></div></div></div>
        <div class="rp-box"><h3>Onde estão as pessoas <small>por faixa de distância (moradores + empregos)</small></h3>${graf}<p class="mut peq"><i class="rp-dot" style="background:#2a6fb0"></i> moradores &nbsp; <i class="rp-dot" style="background:#ee8a3a"></i> trabalhadores (peso 0,5)</p></div></div>` : '<div class="alerta">Este ponto está fora da área com dados de demanda (SP, SC e MG); não há como estimar o fluxo de pessoas sem inventar.</div>'}
        <div class="rp-box rp-lim"><h3>Carros e trânsito</h3><p class="peq">Não há fonte pública que meça a quantidade de carros nem os horários de pico de uma rua. O mapa de fundo (OpenStreetMap) mostra as vias principais; a contagem real de movimento deve ser feita no local. O fluxo acima é uma estimativa de presença de pessoas, não uma contagem.</p></div>`);

      /* p5: concorrência */
      const CC = [['poke', 'Poke', '#e5484d'], ['saudavel', 'Saudável/fit', '#d99a00'], ['acai', 'Açaí', '#b0287a'], ['japones', 'Japonês', '#0e8c8c']];
      const mxC = Math.max(1, ...R.flatMap((r) => CC.map(([k]) => c.concPerto(p.lat, p.lng, r)[k])));
      const barrasC = CC.map(([k, nm, cor]) => `<div class="rp-cc"><b>${nm}</b>${R.map((r) => { const v = c.concPerto(p.lat, p.lng, r)[k]; return `<div class="rp-fb"><i class="rp-tag" style="background:${COR_R[r]}">${r} km</i>${barra(v, cor, mxC)}<em>${fmt(v)}</em></div>`; }).join('')}</div>`).join('');
      const tabV = vizinhos.slice(0, 10).map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.nome)}</td><td>${x.d < 1 ? Math.round(x.d * 1000) + ' m' : fmt(x.d, 1) + ' km'}</td></tr>`).join('');
      const mC = mapaEstatico({ G, esc, w: 720, h: 330, zMax: 15, aria: 'Mapa dos concorrentes de poke', circulos: circ,
        pontos: [...vizinhos.map((x) => ({ p: [x.lat, x.lng], tipo: 'conc', fora: true })), ...vizinhos.slice(0, 10).map((x, i) => ({ p: [x.lat, x.lng], tipo: 'polo', num: i + 1, cor: COR.verm, fora: true })), ...lojasP.map((x) => Object.assign({}, x, { rot: null })), aqui] });
      h += pg('ponto', `${titulo(5, 'Concorrência', 'CNPJ ativo de restaurante ou lanchonete cujo nome fantasia indica a categoria (quem não usa essas palavras no nome não aparece)')}
        <div class="rp-duas g4"><div class="rp-box"><h3>Concorrentes por categoria</h3>${barrasC}</div><div class="rp-box"><h3>Poke mais próximos</h3><table class="cmp"><thead><tr><th>#</th><th>Nome (CNPJ)</th><th>Distância</th></tr></thead><tbody>${tabV || '<tr><td colspan="3" class="mut">nenhum poke no raio</td></tr>'}</tbody></table></div></div>${mC}${legenda([[COR.verm, 'concorrente de poke (os 10 mais próximos numerados)'], [COR.verde, 'loja Mana Poke'], [COR.lar, 'este ponto']])}
        <div class="rp-box"><h3>Lojas Mana Poke por perto</h3>${R.map((r) => { const a = c.analisar(p, r); return `<p class="peq"><b>${r} km:</b> ${a.r.lojas_dentro.length ? a.r.lojas_dentro.map((x) => esc(x.nome) + ' (' + fmt(x.d, 1) + ' km)').join(', ') : 'nenhuma dentro do raio'}${a.r.lojas_sobrepostas.filter((x) => x.d > r).length ? ' · círculos sobrepostos: ' + a.r.lojas_sobrepostas.filter((x) => x.d > r).map((x) => esc(x.nome) + ' (' + fmt(x.d, 1) + ' km)').join(', ') : ''}</p>`; }).join('')}</div>`);

      /* p6: cidade (melhores localidades + indicadores) */
      h += pg('ponto', m ? `${titulo(6, 'A cidade e as melhores localidades')}${blocoLocalidades(m, R0, p, 'Melhores localidades em ' + esc(m.nome))}${blocoCidadeVisual(m)}` : `${titulo(6, 'A cidade')}<div class="alerta">Este ponto está fora de SP, SC e MG, que são as áreas com totais na base.</div>`);

      /* p7: checklist + fontes */
      h += pg('ponto', `${titulo(7, 'Checklist de validação no local')}<div class="rp-chk">${['Contar o movimento no almoço e no jantar, em dia útil e no fim de semana', 'Conferir o fluxo de carros e de pedestres na rua do imóvel (os dados públicos não medem)', 'Confirmar aluguel, condomínio, metragem e prazo do contrato', 'Checar alvará, zoneamento e se o ponto permite o negócio', 'Visitar os concorrentes de poke mais próximos: preço, fila e horários', 'Confirmar a situação das lojas Mana Poke vizinhas com a operação', ...(p.precisao && p.precisao !== 'pino_manual' && p.precisao !== 'coordenada' && !eLoja ? ['Arrastar o pino até o endereço exato e gerar o relatório de novo'] : [])].map((t) => `<p><i></i>${t}</p>`).join('')}</div>${avisosCurtos(p, R)}${FONTES()}`);
      return h;
    }
    function avisosCurtos(p, R) {
      const v = []; const visto = new Set();
      for (const r of R) for (const [k, t] of c.avisos(p, r, c.analisar(p, r))) if (!visto.has(t)) { visto.add(t); v.push([k, t]); }
      return v.length ? `<div class="rp-box"><h3>Avisos</h3>${v.map(([k, t]) => `<div class="alerta ${k}">${t}</div>`).join('')}</div>` : '';
    }

    /* ===== 2. cidade ===== */
    function cidade(m) {
      pgN = 0;
      const R = rs(); const R0 = R[0]; const lj = c.lojasNaCidade(m); const viz = lj.length ? [] : c.lojasVizinhas(m); const bs = c.bairrosDaCidade(m);
      const cands = c.ordenar(c.S.cand.filter((x) => { const mm = c.cidadeDe(x.lat, x.lng); return mm && mm.cd === m.cd; }));
      const centro = c.centroCidade(m);
      const so1 = bs.length === 1 && c.norm(bs[0].bairro) === m.key;
      const bairrosMapa = so1 ? [] : bs.filter((x) => x.lat != null).slice(0, 8);
      const pf = [...bairrosMapa.filter((x) => x.lat != null).map((x) => [x.lat, x.lng]), ...[...lj, ...viz].filter((l) => l.lat != null).map((l) => [l.lat, l.lng]), ...cands.map((x) => [x.lat, x.lng])];
      const cx = centro || (pf.length ? pf[0] : null);
      const Rc = cx ? Math.min(14, Math.max(2.5, 1.2 * Math.max(0, ...pf.map((q) => G.haversineKm(cx, q))))) : 0;
      const celC = cx ? celulasDe(cx[0], cx[1], Rc, 'gente') : null;
      const mapa = mapaEstatico({ G, esc, w: 720, h: 270, zMax: 14, aria: `Mapa de ${m.nome}: presença de pessoas, principais bairros, lojas e candidatas`, celulas: celC, extra: centro ? [centro] : [],
        pontos: [...bairrosMapa.map((x) => ({ p: [x.lat, x.lng], tipo: 'bairro', rot: x.bairro })), ...[...lj, ...viz].filter((l) => l.lat != null).map((l) => ({ p: [l.lat, l.lng], tipo: 'loja', rot: lojaRot(l) })), ...cands.map((x) => ({ p: [x.lat, x.lng], tipo: 'cand', num: c.S.cand.indexOf(x) + 1, rot: x.nome }))] });
      const resumo = [`${fmt(m.pop)} moradores · ${fmt(m.dens)} por km² urbano`, lj.length ? `${lj.length} loja${lj.length > 1 ? 's' : ''} Mana Poke (${fmt(m.pop / lj.length)} moradores por loja)` : (viz.length ? 'sem loja na cidade, mas há loja a até 5 km de bairros daqui' : 'nenhuma loja Mana Poke avaliada por perto'), cands.length ? `${cands.length} candidata${cands.length > 1 ? 's' : ''} sua${cands.length > 1 ? 's' : ''} aqui` : 'nenhuma candidata cadastrada aqui'];
      const kp = [cartao(reais(m.consumo), 'potencial de consumo por mês'), cartao(fmt(m.pop), 'moradores (Censo 2022)'), cartao(m.renda ? 'R$ ' + fmt(m.renda) : '—', 'renda média do responsável'), cartao(fmt(m.empregos), 'empregos formais (RAIS)'), cartao(fmt(m.restaurantes), 'restaurantes e lanchonetes'), cartao(fmt(m.academias), 'academias')];
      let h = pg('cidade', `<div class="rp-topo"><div class="rp-tit"><h1>${esc(m.nome)}</h1><p class="rp-sub">${resumo.join(' · ')}</p></div><div class="rp-aneis">${anel(m.indice, false, 'Índice da cidade', 'média de 4 posições (0 a 100)')}</div></div>
        <div class="rp-kk k3">${kp.join('')}</div>${mapa}<div class="rp-mapleg l2">${celC ? `<div><b>Presença de pessoas ao longo do dia</b>${escalaLeg(celC.rampa, 'menor', 'maior')}<small>moradores + 0,5 × empregos formais, por quadra de 500 m</small></div>` : '<div></div>'}<div>${legenda([[COR.verde, 'loja Mana Poke'], [COR.roxo, 'candidata'], [COR.cz, 'principal bairro', 'bairro']])}</div></div>${blocoCidadeVisual(m)}`);
      let cc = '';
      if (cands.length) {
        cc += `<div class="rp-box"><h3>Candidatas em ${esc(m.nome)} <small>ranking por nota</small></h3>${cands.map((x) => `<div class="rp-l rp-lc"><span class="pinx" style="background:${COR.roxo}">${c.S.cand.indexOf(x) + 1}</span><div class="rp-ln"><b>${esc(x.nome)}</b><small>${esc(nomeBairro(x))}${x.precisao !== 'pino_manual' && x.precisao !== 'coordenada' ? ' · ponto aproximado' : ''}</small></div><div class="rp-rr">${R.map((r) => { const a = c.analisar(x, r); const ok2 = a.agg.cobertura >= 0.5; return `<div class="rp-fb"><i class="rp-tag" style="background:${COR_R[r]}">${r} km</i>${barra(a.n.nota, cor3(a.n.nota), 100)}<em>${a.n.nota == null ? '—' : Math.round(a.n.nota) + (a.n.parcial ? '*' : '')}</em><small>${fmt(a.r.pct_nova)}% novo${ok2 ? ' · ' + mil(a.agg.pop) + ' mor.' : ''}</small></div>`; }).join('')}</div></div>`).join('')}<p class="mut peq">* nota parcial: falta algum componente (por exemplo, a viabilidade do imóvel). Pontos aproximados devem ser confirmados no local.</p></div>`;
      } else cc += '<div class="rp-box"><h3>Candidatas</h3><p class="mut peq">Nenhuma candidata cadastrada nesta cidade. Adicione na aba Candidatas e gere o relatório de novo para ver o ranking.</p></div>';
      h += pg('cidade', `${titulo(1, 'Melhores localidades', 'Onde olhar primeiro dentro da cidade')}${blocoLocalidades(m, R0, null, 'Ranking dos bairros por nota')}${cc}`);
      h += pg('cidade', `${bs.length && !so1 ? `<div class="rp-box"><h3>Principais bairros</h3><table class="cmp bairros"><thead><tr><th>Bairro</th><th>Moradores</th><th>Renda média</th><th>Consumo por mês</th></tr></thead><tbody>${bs.map((x) => `<tr><td>${esc(x.bairro)}<div class="peq perto">Loja mais próxima: ${c.textoPerto(x, m)}</div></td><td>${fmt(x.pop)}</td><td>${x.renda ? 'R$ ' + fmt(x.renda) : '—'}</td><td>${reais(x.massa_renda)}</td></tr>`).join('')}</tbody></table></div>` : ''}${FONTES()}`);
      return h;
    }

    /* ===== 3. comparativo ===== */
    function melhorIdx(vals, modo) {
      const v = vals.map((x, i) => [x, i]).filter((x) => x[0] != null && isFinite(x[0]));
      if (v.length < 2) return new Set();
      const alvo = modo === 'min' ? Math.min(...v.map((x) => x[0])) : Math.max(...v.map((x) => x[0]));
      if (v.every((x) => x[0] === alvo)) return new Set();
      return new Set(v.filter((x) => x[0] === alvo).map((x) => x[1]));
    }
    function tabelaLado(cs, R, soExtras) {
      const A = cs.map((p) => { const a = c.analisar(p, R); return { p, a, cc: c.concPerto(p.lat, p.lng, R), ok: a.agg.cobertura >= 0.5 }; });
      const nulo = (x, f) => (x.ok ? f(x) : null);
      const linhas = [
        ['Nota (0 a 100)', (x) => x.a.n.nota, (x) => badge(x.a.n.nota, x.a.n.parcial) + ` <span class="mut peq">${veredito(x.a.n.nota)}</span>`, 'max'],
        ['Área nova (% do círculo)', (x) => x.a.r.pct_nova, (x) => fmt(x.a.r.pct_nova) + '%', 'max'],
        ['Lojas Mana Poke dentro do raio', (x) => x.a.r.lojas_dentro.length, (x) => fmt(x.a.r.lojas_dentro.length), 'min'],
        ['Loja Mana Poke mais próxima', (x) => (x.a.r.mais_proxima ? x.a.r.mais_proxima.d : null), (x) => (x.a.r.mais_proxima ? esc(x.a.r.mais_proxima.nome) + '<br><span class="mut">' + fmt(x.a.r.mais_proxima.d, 1) + ' km</span>' : '—'), null],
        ['Moradores', (x) => nulo(x, (y) => y.a.agg.pop), (x) => (x.ok ? fmt(x.a.agg.pop) : '—'), 'max'],
        ['Renda média do responsável', (x) => nulo(x, (y) => y.a.agg.renda_media_resp), (x) => (x.ok && x.a.agg.renda_media_resp != null ? 'R$ ' + fmt(x.a.agg.renda_media_resp) : '—'), 'max'],
        ['Potencial de consumo por mês', (x) => nulo(x, (y) => y.a.agg.massa_renda), (x) => (x.ok ? reais(x.a.agg.massa_renda) : '—'), 'max'],
        ['Empregos formais', (x) => nulo(x, (y) => y.a.agg.empregos), (x) => (x.ok ? fmt(x.a.agg.empregos) : '—'), 'max'],
        ['Moradores por km²', (x) => nulo(x, (y) => y.a.agg.densidade_km2), (x) => (x.ok ? fmt(x.a.agg.densidade_km2) : '—'), 'max'],
        ['Restaurantes e lanchonetes', (x) => nulo(x, (y) => y.a.agg.restaurantes), (x) => (x.ok ? fmt(x.a.agg.restaurantes) : '—'), null],
        ['Academias', (x) => nulo(x, (y) => y.a.agg.academias), (x) => (x.ok ? fmt(x.a.agg.academias) : '—'), null],
        ['Concorrentes de poke', (x) => x.cc.poke, (x) => fmt(x.cc.poke), 'min'],
        ['Saudável/fit · açaí · japonês', (x) => null, (x) => `${fmt(x.cc.saudavel)} · ${fmt(x.cc.acai)} · ${fmt(x.cc.japones)}`, null],
      ];
      const EXTRAS = new Set(['Loja Mana Poke mais próxima', 'Lojas Mana Poke dentro do raio', 'Moradores por km²', 'Academias', 'Saudável/fit · açaí · japonês']);
      const tr = linhas.filter((l) => !soExtras || EXTRAS.has(l[0])).map(([rot, v, f, modo]) => { const best = modo ? melhorIdx(A.map(v), modo) : new Set(); return `<tr><th scope="row">${rot}</th>${A.map((x, i) => `<td${best.has(i) ? ' class="top"' : ''}>${f(x)}</td>`).join('')}</tr>`; }).join('');
      const head = A.map((x, i) => `<th><span class="pinx" style="background:${COR_CAND[i % 3]}">${c.S.cand.indexOf(x.p) + 1 || i + 1}</span> ${esc(x.p.nome)}<div class="peq mut">${esc(nomeBairro(x.p))}</div></th>`).join('');
      return `<table class="cmp lado"><thead><tr><th></th>${head}</tr></thead><tbody>${tr}</tbody></table><p class="mut peq">Em negrito com fundo verde: o melhor valor da linha (maior, ou menor onde menos é melhor). Sem destaque quando todos empatam ou quando o número só descreve o entorno.</p>`;
    }
    /** Gráficos lado a lado: uma barra por candidata em cada medida (mais curto de ler que a tabela). */
    function graficosLado(cs, R) {
      const A = cs.map((p, i) => ({ p, i, a: c.analisar(p, R), cc: c.concPerto(p.lat, p.lng, R) })); const ok = (x) => x.a.agg.cobertura >= 0.5;
      const M = [['Nota (0 a 100)', (x) => x.a.n.nota, (v) => Math.round(v), 'max', 100], ['Área nova (% do círculo)', (x) => x.a.r.pct_nova, (v) => fmt(v) + '%', 'max', 100],
        ['Moradores', (x) => (ok(x) ? x.a.agg.pop : null), (v) => fmt(v), 'max'], ['Renda média do responsável', (x) => (ok(x) ? x.a.agg.renda_media_resp : null), (v) => 'R$ ' + fmt(v), 'max'],
        ['Empregos formais', (x) => (ok(x) ? x.a.agg.empregos : null), (v) => fmt(v), 'max'], ['Potencial de consumo por mês', (x) => (ok(x) ? x.a.agg.massa_renda : null), (v) => reais(v), 'max'],
        ['Concorrentes de poke (CNPJ)', (x) => x.cc.poke, (v) => fmt(v), 'min'], ['Restaurantes e lanchonetes', (x) => (ok(x) ? x.a.agg.restaurantes : null), (v) => fmt(v), null]];
      return `<div class="rp-gl">${M.map(([rot, f, fm, modo, mx]) => { const v = A.map(f); const max = mx || Math.max(...v.filter((q) => q != null), 1); const best = modo ? melhorIdx(v, modo) : new Set();
        return `<div class="rp-box"><h3>${rot}${modo === 'min' ? ' <small>menos é melhor</small>' : ''}</h3>${A.map((x, k) => `<div class="rp-fb"><span class="pinx" style="background:${COR_CAND[k % 3]}">${c.S.cand.indexOf(x.p) + 1 || k + 1}</span>${v[k] == null ? '<span class="rp-bar off"></span><em>—</em>' : barra(v[k], COR_CAND[k % 3], max) + `<em${best.has(k) ? ' class="top"' : ''}>${fm(v[k])}</em>`}</div>`).join('')}</div>`; }).join('')}</div>`;
    }
    function comparativo(cs) {
      pag = { n: 0, capa: true };
      const R = rs();
      const circ = []; cs.forEach((p, i) => R.forEach((r) => circ.push({ c: [p.lat, p.lng], r, cor: COR_CAND[i % 3], fill: r === Math.min(...R) ? 0.07 : 0.02, dash: r === Math.max(...R) && R.length > 1 ? '8 5' : null, largura: 2.4 })));
      const lojasVis = new Map(); cs.forEach((p) => lojasPerto(p.lat, p.lng, Math.max(...R)).forEach((l) => lojasVis.set(l.id, l)));
      const mapa = mapaEstatico({ G, esc, w: 720, h: 560, zMax: 14, aria: 'Mapa com as candidatas e seus círculos de raio',
        circulos: circ, pontos: [...[...lojasVis.values()].map((l) => ({ p: [l.lat, l.lng], tipo: 'loja' })), ...cs.map((p, i) => ({ p: [p.lat, p.lng], tipo: 'cand', num: c.S.cand.indexOf(p) + 1 || i + 1, cor: COR_CAND[i % 3], rot: p.nome }))] });
      const frases = R.map((r) => {
        const A = cs.map((p) => ({ p, a: c.analisar(p, r) })); const ord = A.slice().sort((x, y) => (y.a.n.nota == null ? -1 : y.a.n.nota) - (x.a.n.nota == null ? -1 : x.a.n.nota));
        const dd = c.dadosCenario(cs, r); const pc = dd.cn.soma_individual_km2 ? (100 * dd.cn.canibalizacao_km2) / dd.cn.soma_individual_km2 : 0;
        return `<b>${r} km:</b> ${ord.map((x) => `${esc(x.p.nome)} <b>${x.a.n.nota == null ? '—' : Math.round(x.a.n.nota)}${x.a.n.parcial && x.a.n.nota != null ? '*' : ''}</b>`).join(' · ')}. Abrindo as ${cs.length} juntas, ${fmt(pc)}% da área nova somada se sobrepõe entre elas${dd.okConj ? `; o conjunto alcança ${mil(dd.conj.pop)} moradores novos e ${reais(dd.conj.massa_renda)} de consumo por mês` : ''}.`;
      });
      const cardsC = cs.map((p, i) => `<div class="rp-cc2" style="border-top-color:${COR_CAND[i % 3]}"><div class="rp-cn"><span class="pinx" style="background:${COR_CAND[i % 3]}">${c.S.cand.indexOf(p) + 1 || i + 1}</span><b>${esc(p.nome)}</b></div><small>${esc(nomeBairro(p))}</small><div class="rp-aneis">${R.map((r) => { const a = c.analisar(p, r); return anel(a.n.nota, a.n.parcial, r + ' km', veredito(a.n.nota)); }).join('')}</div></div>`).join('');
      pgN = 0;
      let h = pg('comparativo', `<h1>${cs.map((p) => esc(p.nome)).join(' × ')}</h1><p class="rp-sub">${cs.length} candidatas comparadas lado a lado · raio${R.length > 1 ? 's' : ''} de ${R.join(' e ')} km · ${c.F().lojas.length} lojas Mana Poke avaliadas</p>
        <div class="rp-cards">${cardsC}</div>
        <div class="rp-rec"><h3>Em resumo</h3><ul>${frases.map((f) => `<li>${f}</li>`).join('')}</ul></div>
        ${mapa}${legenda([...cs.map((p, i) => [COR_CAND[i % 3], esc(p.nome)]), [COR.verde, 'loja Mana Poke'], ...(R.length > 1 ? [['#555', `contorno cheio ${Math.min(...R)} km · tracejado ${Math.max(...R)} km`, 'anel']] : [])])}`, true);
      let nS = 0;
      for (const r of R) h += pg('comparativo', `${titulo(++nS, `Raio de ${r} km: lado a lado`, 'Uma barra por candidata em cada medida; em negrito, o melhor valor')}${graficosLado(cs, r)}<div class="rp-box rp-flow"><h3>Fatores da nota de ${r} km</h3>${tabelaNotas(cs, r)}</div>`);
      let ce = ''; for (const r of R) ce += c.blocoCenario(cs, r);
      h += pg('comparativo', `${titulo(++nS, 'Abrindo juntas: o que cada abertura acrescenta')}${ce}`);
      h += pg('comparativo', `${titulo(++nS, 'Dados complementares', 'O que os gráficos não mostram')}${R.map((r) => `<h3 class="rp-h3">Raio de ${r} km</h3>${tabelaLado(cs, r, true)}`).join('')}${FONTES()}`);
      return h;
    }

    /* ===== 4. ranking de todas as candidatas (botão de Ajustes) ===== */
    function ranking() {
      pgN = 0;
      const R = rs(); const cands = c.ordenar(c.S.cand);
      const mapa = cands.length ? mapaEstatico({ G, esc, w: 720, h: 380, zMax: 14, aria: 'Mapa das candidatas e das lojas Mana Poke',
        pontos: [...c.F().lojas.filter((l) => cands.some((x) => G.haversineKm([l.lat, l.lng], [x.lat, x.lng]) <= 12)).map((l) => ({ p: [l.lat, l.lng], tipo: 'loja', rot: null, fora: true })), ...cands.map((x) => ({ p: [x.lat, x.lng], tipo: 'cand', num: c.S.cand.indexOf(x) + 1 }))] }) : '';
      const lista = cands.map((x) => `<div class="rp-l rp-lc"><span class="pinx" style="background:${COR.roxo}">${c.S.cand.indexOf(x) + 1}</span><div class="rp-ln"><b>${esc(x.nome)}</b><small>${esc(nomeBairro(x))}${x.precisao !== 'pino_manual' && x.precisao !== 'coordenada' ? ' · ponto aproximado' : ''}</small></div><div class="rp-rr">${R.map((r) => { const a = c.analisar(x, r); const ok2 = a.agg.cobertura >= 0.5; return `<div class="rp-fb"><i class="rp-tag" style="background:${COR_R[r]}">${r} km</i>${barra(a.n.nota, cor3(a.n.nota), 100)}<em>${a.n.nota == null ? '—' : Math.round(a.n.nota) + (a.n.parcial ? '*' : '')}</em><small>${fmt(a.r.pct_nova)}% novo${ok2 ? ' · ' + mil(a.agg.pop) + ' mor.' : ''}</small></div>`; }).join('')}</div></div>`).join('');
      let h = pg('ranking', `<h1>Ranking das candidatas</h1><p class="rp-sub">${cands.length} candidata${cands.length === 1 ? '' : 's'} · raio${R.length > 1 ? 's' : ''} de ${R.join(' e ')} km · ${c.F().lojas.length} lojas Mana Poke avaliadas</p>
        ${cands.length ? `${mapa}${legenda([[COR.roxo, 'candidata (número do ranking)'], [COR.verde, 'loja Mana Poke']])}<div class="rp-lista">${lista}</div><p class="mut peq">* nota parcial: falta algum componente (por exemplo, a viabilidade do imóvel). Pontos marcados como aproximados devem ser confirmados no local.</p>` : '<div class="rp-box"><p class="mut">Nenhuma candidata cadastrada. Adicione na aba Candidatas.</p></div>'}`);
      if (cands.length) { let t = `${titulo(1, 'Fatores da nota', 'Cada fator de 0 a 100: verde 60+, amarelo 40 a 59, vermelho abaixo de 40')}`; for (const r of R) t += `<div class="rp-box rp-flow"><h3>Fatores da nota de ${r} km</h3>${tabelaNotas(cands, r)}</div>`; h += pg('ranking', t + FONTES()); }
      return h;
    }

    return { ponto, cidade, comparativo, ranking };
  }

  /** Coloca o HTML no #relatorio, espera os quadros do mapa e abre a janela de impressão (Salvar como PDF). */
  function imprimir(html, tituloArquivo, aoPronto) {
    const el = document.getElementById('relatorio'); el.innerHTML = html;
    const antes = document.title; document.title = tituloArquivo || antes;
    const imgs = Array.from(el.querySelectorAll('.rmapa img'));
    const espera = Promise.all(imgs.map((im) => (im.complete ? 1 : new Promise((r) => { im.onload = im.onerror = r; }))));
    const fim = () => { document.title = antes; el.innerHTML = ''; window.removeEventListener('afterprint', fim); };
    window.addEventListener('afterprint', fim);
    Promise.race([espera, new Promise((r) => setTimeout(r, 6000))]).then(() => { if (aoPronto) aoPronto(); window.print(); });
  }

  return { mercator, enquadrar, mapaEstatico, criar, imprimir, legenda };
});
