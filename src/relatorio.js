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
    for (let z = zMax; z >= 3; z--) {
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
    const tx0 = Math.floor(ox / TILE), tx1 = Math.floor((ox + w) / TILE), ty0 = Math.max(0, Math.floor(oy / TILE)), ty1 = Math.min(n - 1, Math.floor((oy + h) / TILE));
    let imgs = '';
    for (let tx = tx0; tx <= tx1; tx++) for (let ty = ty0; ty <= ty1; ty++) {
      const xm = ((tx % n) + n) % n;
      imgs += `<img alt="" decoding="async" src="${urlQuadro(z, xm, ty)}" style="left:${((tx * TILE - ox) / w) * 100}%;top:${((ty * TILE - oy) / h) * 100}%;width:${(TILE / w) * 100}%;height:${(TILE / h) * 100}%">`;
    }
    let svg = '';
    for (const c of opt.circulos || []) {
      const d = G.circleRing(c.c, c.r, 120).map((q, i) => { const [x, y] = xy(q[1], q[0]); return (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }).join('') + 'Z';
      svg += `<path d="${d}" fill="${c.fill ? c.cor : 'none'}" fill-opacity="${c.fill || 0}" stroke="${c.cor}" stroke-width="${c.largura || 2}"${c.dash ? ` stroke-dasharray="${c.dash}"` : ''}/>`;
    }
    const dentro = (x, y) => x > -30 && x < w + 30 && y > -30 && y < h + 30;
    const ordem = { bairro: 0, conc: 1, loja: 2, cand: 3 };
    const halo = 'paint-order="stroke" stroke="#fff" stroke-width="3.2" stroke-linejoin="round"';
    for (const p of (opt.pontos || []).slice().sort((a, b) => ordem[a.tipo] - ordem[b.tipo])) {
      const [x, y] = xy(p.p[0], p.p[1]); if (!dentro(x, y)) continue;
      const X = x.toFixed(1), Y = y.toFixed(1);
      if (p.tipo === 'conc') svg += `<circle cx="${X}" cy="${Y}" r="3.3" fill="${p.cor || COR.verm}" stroke="#fff" stroke-width="1"/>`;
      else if (p.tipo === 'bairro') svg += `<rect x="${(x - 3.5).toFixed(1)}" y="${(y - 3.5).toFixed(1)}" width="7" height="7" fill="#fff" stroke="${COR.cz}" stroke-width="1.6" transform="rotate(45 ${X} ${Y})"/>${p.rot ? `<text x="${(x + 8).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="10.5" font-style="italic" fill="#3d4642" ${halo}>${esc(p.rot)}</text>` : ''}`;
      else if (p.tipo === 'loja') svg += `<circle cx="${X}" cy="${Y}" r="7" fill="${p.cor || COR.verde}" stroke="#fff" stroke-width="2"/><circle cx="${X}" cy="${Y}" r="2.4" fill="#fff"/>${p.rot ? `<text x="${(x + 10).toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="10.5" font-weight="700" fill="#0d4a33" ${halo}>${esc(p.rot)}</text>` : ''}`;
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
      const linhas = lista.map((p) => { const a = c.analisar(p, R); return `<tr><td>${esc(p.nome)}</td><td>${badge(a.n.nota, a.n.parcial)}</td>${a.n.componentes.map((k) => `<td>${k.disponivel ? fmt(k.valor) : '—'}</td>`).join('')}</tr>`; }).join('');
      return `<table class="cmp comps"><thead><tr><th>Ponto</th><th>Nota</th>${head}</tr></thead><tbody>${linhas}</tbody></table>
        <p class="mut peq">Cada componente vai de 0 a 100 e compara o ponto com os demais pontos urbanos da área coberta pelos dados; “—” = sem dado (o peso é redistribuído e a nota fica parcial *). Componentes: renda e população do raio, comércio de comida, público saudável (academias como indicador indireto), área nova (fora do alcance das lojas atuais) e a viabilidade do imóvel informada por quem avalia.</p>`;
    }

    /* ===== 1. ponto ===== */
    function ponto(p) {
      pag = { n: 0, capa: true };
      const R = rs(); const eLoja = !!p._loja; const m = c.cidadeDe(p.lat, p.lng);
      const resumo = R.map((r) => { const a = c.analisar(p, r); const cc = c.concPerto(p.lat, p.lng, r); const okD = a.agg.cobertura >= 0.5;
        return `<tr><td><b>${r} km</b></td><td>${badge(a.n.nota, a.n.parcial)} <span class="mut peq">${veredito(a.n.nota)}</span></td><td>${fmt(a.r.pct_nova)}%</td><td>${okD ? fmt(a.agg.pop) : '—'}</td><td>${okD && a.agg.renda_media_resp != null ? 'R$ ' + fmt(a.agg.renda_media_resp) : '—'}</td><td>${okD ? fmt(a.agg.empregos) : '—'}</td><td>${fmt(a.r.lojas_dentro.length)}</td><td>${fmt(cc.poke)}</td></tr>`; }).join('');
      const a0 = c.analisar(p, R[0]); const mp = a0.r.mais_proxima;
      const frases = [];
      frases.push(`<b>Nota${R.length > 1 ? 's' : ''}:</b> ${R.map((r) => { const a = c.analisar(p, r); return `${r} km = ${a.n.nota == null ? 'sem nota' : Math.round(a.n.nota) + (a.n.parcial ? '*' : '')} (${veredito(a.n.nota)})`; }).join(' · ')}.`);
      if (mp) frases.push(a0.r.pct_nova < 25 && !eLoja ? `Só <b>${fmt(a0.r.pct_nova)}%</b> da área do círculo de ${R[0]} km é nova: abrir aqui tende a dividir clientes com ${esc(mp.nome)} (${fmt(mp.d, 1)} km).` : `<b>${fmt(a0.r.pct_nova)}%</b> da área do círculo de ${R[0]} km ainda não é atendida por loja Mana Poke; a mais próxima é ${esc(mp.nome)}, a ${fmt(mp.d, 1)} km.`);
      else frases.push('Nenhuma loja Mana Poke avaliada por perto: a área toda é nova.');
      if (m) frases.push(`Fica em <b>${esc(m.nome)}</b>: ${m.rkCons || '—'}º em potencial de consumo e ${m.rkPop}º em moradores entre ${fmt(c.MUN.n)} cidades.`);
      const att = []; const visto = new Set();
      for (const r of R) for (const [k, t] of c.avisos(p, r, c.analisar(p, r))) if (k === 'verm' && !visto.has(t)) { visto.add(t); att.push(t); }
      const mapa = mapaEstatico({ G, esc, w: 720, h: 600, zMax: 15, aria: 'Mapa do ponto com os círculos de raio e as lojas Mana Poke',
        circulos: R.map((r) => ({ c: [p.lat, p.lng], r, cor: COR_R[r] || COR.verde, fill: 0.06, largura: 2.4 })),
        pontos: [...lojasPerto(p.lat, p.lng, Math.max(...R) * 0.75).filter((l) => !p._loja || l.id !== p._loja.id).map((l) => ({ p: [l.lat, l.lng], tipo: 'loja', rot: lojaRot(l) })), { p: [p.lat, p.lng], tipo: 'cand', num: eLoja ? 'L' : (c.S.cand.indexOf(p) + 1) || '•', cor: COR.lar, rot: p.nome }] });
      const p1 = `<h1>${esc(p.nome)}</h1>
        <p class="rp-sub"><b>${esc(nomeBairro(p))}</b> · ${esc(p.referencia || '')} · ${fmt(p.lat, 5)}, ${fmt(p.lng, 5)}${p.precisao ? ' · ' + esc(c.ROT_P[p.precisao] || '') : ''}</p>
        ${eLoja ? `<p class="rp-sub mut">Loja da rede (${esc(c.txtStatus(p._loja))}): os números são da região em volta dela; a sobreposição desconta a própria loja.</p>` : ''}
        <div class="caixa rp-resp"><h3>Resposta rápida</h3><ul>${frases.map((f) => `<li>${f}</li>`).join('')}</ul>
        ${att.length ? `<div class="alerta verm"><b>Atenção:</b> ${att.join(' ')}</div>` : ''}</div>
        <table class="cmp resumo-r"><thead><tr><th>Raio</th><th>Nota</th><th>Área nova</th><th>Moradores</th><th>Renda média</th><th>Empregos</th><th>Lojas dentro</th><th>Poke (CNPJ)</th></tr></thead><tbody>${resumo}</tbody></table>
        ${mapa}${legenda([[COR.lar, eLoja ? 'este ponto (loja)' : 'este ponto'], [COR.verde, 'loja Mana Poke'], [COR.verde, 'raio de 3 km', 'anel'], [COR.az, 'raio de 5 km', 'anel']].filter((x) => x[1] !== 'raio de 3 km' || R.includes(3)).filter((x) => x[1] !== 'raio de 5 km' || R.includes(5)))}`;
      let h = pagina(eLoja ? 'loja' : 'ponto', p1, true);
      const cidadeFim = `${m ? c.blocoCidade(p, R[0]) : '<div class="caixa"><h3>A cidade como um todo</h3><p class="mut">Este ponto está fora de SP, SC e MG, que são as áreas com totais na base.</p></div>'}${FONTES()}`;
      for (const r of R) {
        const m2 = mapaEstatico({ G, esc, w: 720, h: 290, zMax: 15, aria: `Mapa do raio de ${r} km: área nova, lojas atuais e concorrentes de poke`,
          circulos: [...lojasPerto(p.lat, p.lng, r).filter((l) => !p._loja || l.id !== p._loja.id).map((l) => ({ c: [l.lat, l.lng], r, cor: COR.cz, fill: 0.1, dash: '5 4', largura: 1.4, fora: true })), { c: [p.lat, p.lng], r, cor: COR_R[r] || COR.verde, fill: 0.08, largura: 2.6 }],
          pontos: [...concNoMapa(p.lat, p.lng, r), ...lojasPerto(p.lat, p.lng, r).filter((l) => !p._loja || l.id !== p._loja.id).map((l) => ({ p: [l.lat, l.lng], tipo: 'loja', rot: lojaRot(l), fora: true })), { p: [p.lat, p.lng], tipo: 'cand', num: eLoja ? 'L' : (c.S.cand.indexOf(p) + 1) || '•', cor: COR.lar }] });
        h += pagina(eLoja ? 'loja' : 'ponto', `<h2>Raio de ${r} km · ${esc(p.nome)}</h2>${m2}${legenda([[COR_R[r] || COR.verde, `círculo de ${r} km do ponto`, 'anel'], [COR.cz, 'área já coberta pelas lojas (mesmo raio)', 'anel'], [COR.verm, 'concorrente de poke (CNPJ ativo)']])}${c.blocoRaio(p, r)}${r === R[R.length - 1] ? cidadeFim : ''}`);
      }
      return h;
    }

    /* ===== 2. cidade ===== */
    function cidade(m) {
      pag = { n: 0, capa: true };
      const R = rs(); const lj = c.lojasNaCidade(m); const viz = lj.length ? [] : c.lojasVizinhas(m); const bs = c.bairrosDaCidade(m);
      const so1 = bs.length === 1 && c.norm(bs[0].bairro) === m.key;
      const cands = c.ordenar(c.S.cand.filter((x) => { const mm = c.cidadeDe(x.lat, x.lng); return mm && mm.cd === m.cd; }));
      const centro = c.centroCidade(m);
      const bairrosMapa = so1 ? [] : bs.filter((x) => x.lat != null).slice(0, 8);
      const mapa = mapaEstatico({ G, esc, w: 720, h: 470, zMax: 14, aria: `Mapa de ${m.nome}: principais bairros, lojas e candidatas`,
        extra: centro ? [centro] : [],
        pontos: [...bairrosMapa.map((x) => ({ p: [x.lat, x.lng], tipo: 'bairro', rot: x.bairro })), ...[...lj, ...viz].filter((l) => l.lat != null).map((l) => ({ p: [l.lat, l.lng], tipo: 'loja', rot: lojaRot(l) })), ...cands.map((x) => ({ p: [x.lat, x.lng], tipo: 'cand', num: c.S.cand.indexOf(x) + 1, rot: x.nome }))] });
      const frases = [`<b>${m.rkPop}º</b> em moradores, <b>${m.rkCons || '—'}º</b> em potencial de consumo e <b>${m.rkRenda || '—'}º</b> em renda do responsável entre ${fmt(c.MUN.n)} cidades de SP, SC e MG; índice geral <b>${m.indice == null ? '—' : Math.round(m.indice)}</b> (0 a 100).`,
        lj.length ? `<b>${lj.length}</b> loja${lj.length > 1 ? 's' : ''} Mana Poke na cidade (${lj.map((l) => esc(l.nome)).join(', ')}): ${fmt(m.pop / lj.length)} moradores por loja.` : (viz.length ? `Sem loja dentro da cidade, mas há loja na região (a até 5 km de bairros daqui): ${viz.map((l) => esc(l.nome) + ' (' + esc(l.cidade) + ')').join(', ')}.` : 'Nenhuma loja Mana Poke avaliada nesta cidade nem a até 5 km dos principais bairros.'),
        cands.length ? `<b>${cands.length}</b> candidata${cands.length > 1 ? 's' : ''} sua${cands.length > 1 ? 's' : ''} aqui; maior nota: ${esc(cands[0].nome)} (${R.map((r) => { const a = c.analisar(cands[0], r); return r + ' km = ' + (a.n.nota == null ? '—' : Math.round(a.n.nota)); }).join(' · ')}).` : 'Nenhuma candidata cadastrada nesta cidade ainda.'];
      let h = pagina('cidade', `<h1>${esc(m.nome)}</h1><p class="rp-sub">${fmt(m.pop)} moradores · ${fmt(m.dens)} moradores por km² urbano</p>
        <div class="caixa rp-resp"><h3>Resposta rápida</h3><ul>${frases.map((f) => `<li>${f}</li>`).join('')}</ul></div>
        <div class="kpi">${tile(reais(m.consumo), 'potencial de consumo por mês')}${tile(fmt(m.pop), 'moradores (Censo 2022)')}${tile(m.renda ? 'R$ ' + fmt(m.renda) : '—', 'renda média do responsável')}${tile(fmt(m.empregos), 'empregos formais (RAIS)')}${tile(fmt(m.restaurantes), 'restaurantes e lanchonetes (CNPJ)')}${tile(fmt(m.academias), 'academias (CNPJ)')}</div>
        ${mapa}${legenda([[COR.verde, 'loja Mana Poke'], [COR.roxo, 'candidata'], [COR.cz, 'principal bairro', 'bairro']])}`, true);
      const tabBairros = bs.length && !so1 ? `<table class="cmp bairros"><thead><tr><th>Bairro</th><th>Moradores</th><th>Renda média</th><th>Consumo por mês</th></tr></thead><tbody>${bs.map((x) => `<tr><td>${esc(x.bairro)}<div class="peq perto">Loja mais próxima: ${c.textoPerto(x, m)}</div></td><td>${fmt(x.pop)}</td><td>${x.renda ? 'R$ ' + fmt(x.renda) : '—'}</td><td>${reais(x.massa_renda)}</td></tr>`).join('')}</tbody></table><p class="mut peq">Os ${bs.length} bairros com mais moradores, estimados pela grade de 500 m do Censo 2022 (o bairro vem dos endereços mais próximos, CNPJ e CEP).</p>` : '<p class="mut peq">A base de endereços só distingue um bairro ou localidade nesta cidade; não dá para listar os principais bairros sem inventar.</p>';
      h += pagina('cidade', `<div class="caixa"><h3>Indicadores da cidade</h3>${c.textoIndicadores(m)}${c.textoSuperior(m)}</div><div class="caixa"><h3>Principais bairros</h3>${tabBairros}</div>`);
      let cc = '';
      if (cands.length) {
        cc += `<div class="caixa"><h3>Ranking das candidatas em ${esc(m.nome)}</h3>
          <table class="cmp rank"><thead><tr><th>Candidata</th>${R.map((r) => `<th>Nota ${r} km</th><th>Área nova</th><th>Moradores</th><th>Renda média</th><th>Empregos</th>`).join('')}</tr></thead><tbody>${cands.map((x) => `<tr><td>${c.S.cand.indexOf(x) + 1}. ${esc(x.nome)}<div class="peq mut">${esc(nomeBairro(x))}${x.precisao !== 'pino_manual' && x.precisao !== 'coordenada' ? ' · ponto aproximado' : ''}</div></td>${R.map((r) => { const a = c.analisar(x, r); const ok = a.agg.cobertura >= 0.5; return `<td>${badge(a.n.nota, a.n.parcial)}</td><td>${fmt(a.r.pct_nova)}%</td><td>${ok ? fmt(a.agg.pop) : '—'}</td><td>${ok && a.agg.renda_media_resp != null ? fmt(a.agg.renda_media_resp) : '—'}</td><td>${ok ? fmt(a.agg.empregos) : '—'}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
          <p class="mut peq">* nota parcial: falta algum componente (por exemplo, a viabilidade do imóvel). Pontos marcados como aproximados devem ser confirmados no local.</p></div>`;
        for (const r of R) cc += `<div class="caixa"><h3>Como a nota de ${r} km foi calculada</h3>${tabelaNotas(cands, r)}</div>`;
      } else cc += '<div class="caixa"><h3>Candidatas</h3><p class="mut">Nenhuma candidata cadastrada nesta cidade. Adicione na aba Candidatas e gere o relatório de novo para ver o ranking e a nota explicada.</p></div>';
      h += pagina('cidade', cc + FONTES());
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
    function tabelaLado(cs, R) {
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
      const tr = linhas.map(([rot, v, f, modo]) => { const best = modo ? melhorIdx(A.map(v), modo) : new Set(); return `<tr><th scope="row">${rot}</th>${A.map((x, i) => `<td${best.has(i) ? ' class="top"' : ''}>${f(x)}</td>`).join('')}</tr>`; }).join('');
      const head = A.map((x, i) => `<th><span class="pinx" style="background:${COR_CAND[i % 3]}">${c.S.cand.indexOf(x.p) + 1 || i + 1}</span> ${esc(x.p.nome)}<div class="peq mut">${esc(nomeBairro(x.p))}</div></th>`).join('');
      return `<table class="cmp lado"><thead><tr><th></th>${head}</tr></thead><tbody>${tr}</tbody></table><p class="mut peq">Em negrito com fundo verde: o melhor valor da linha (maior, ou menor onde menos é melhor). Sem destaque quando todos empatam ou quando o número só descreve o entorno.</p>`;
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
      let h = pagina('comparativo', `<h1>${cs.map((p) => esc(p.nome)).join(' × ')}</h1><p class="rp-sub">${cs.length} candidatas comparadas lado a lado · raio${R.length > 1 ? 's' : ''} de ${R.join(' e ')} km · ${c.F().lojas.length} lojas Mana Poke avaliadas</p>
        <div class="caixa rp-resp"><h3>Resposta rápida</h3><ul>${frases.map((f) => `<li>${f}</li>`).join('')}</ul></div>
        ${mapa}${legenda([...cs.map((p, i) => [COR_CAND[i % 3], esc(p.nome)]), [COR.verde, 'loja Mana Poke'], ...(R.length > 1 ? [['#555', `contorno cheio ${Math.min(...R)} km · tracejado ${Math.max(...R)} km`, 'anel']] : [])])}`, true);
      for (const r of R) h += pagina('comparativo', `<h2>Raio de ${r} km · lado a lado</h2>${tabelaLado(cs, r)}<div class="caixa"><h3>Como a nota de ${r} km foi calculada</h3>${tabelaNotas(cs, r)}</div>`);
      let ce = ''; for (const r of R) ce += c.blocoCenario(cs, r);
      h += pagina('comparativo', `<h2>Abrindo juntas: o que cada abertura acrescenta</h2>${ce}${FONTES()}`);
      return h;
    }

    /* ===== 4. ranking de todas as candidatas (botão de Ajustes) ===== */
    function ranking() {
      pag = { n: 0, capa: false };
      const R = rs(); const cands = c.ordenar(c.S.cand);
      const mapa = cands.length ? mapaEstatico({ G, esc, w: 720, h: 420, zMax: 14, aria: 'Mapa das candidatas e das lojas Mana Poke',
        pontos: [...c.F().lojas.filter((l) => cands.some((x) => G.haversineKm([l.lat, l.lng], [x.lat, x.lng]) <= 12)).map((l) => ({ p: [l.lat, l.lng], tipo: 'loja', rot: null })), ...cands.map((x) => ({ p: [x.lat, x.lng], tipo: 'cand', num: c.S.cand.indexOf(x) + 1 }))] }) : '';
      const tr = cands.map((x) => `<tr><td>${c.S.cand.indexOf(x) + 1}. ${esc(x.nome)}<div class="peq mut">${esc(nomeBairro(x))}${x.precisao !== 'pino_manual' && x.precisao !== 'coordenada' ? ' · ponto aproximado' : ''}</div></td>${R.map((r) => { const a = c.analisar(x, r); const ok = a.agg.cobertura >= 0.5; return `<td>${badge(a.n.nota, a.n.parcial)}</td><td>${fmt(a.r.pct_nova)}%</td><td>${ok ? fmt(a.agg.pop) : '—'}</td><td>${ok && a.agg.renda_media_resp != null ? fmt(a.agg.renda_media_resp) : '—'}</td><td>${ok ? fmt(a.agg.empregos) : '—'}</td>`; }).join('')}</tr>`).join('');
      let h = pagina('ranking', `<h1>Ranking das candidatas</h1><p class="rp-sub">${cands.length} candidata${cands.length === 1 ? '' : 's'} · raio${R.length > 1 ? 's' : ''} de ${R.join(' e ')} km · ${c.F().lojas.length} lojas Mana Poke avaliadas</p>
        ${cands.length ? `<table class="cmp rank"><thead><tr><th>Candidata</th>${R.map((r) => `<th>Nota ${r} km</th><th>Área nova</th><th>Moradores</th><th>Renda média</th><th>Empregos</th>`).join('')}</tr></thead><tbody>${tr}</tbody></table><p class="mut peq">* nota parcial: falta algum componente (por exemplo, a viabilidade do imóvel). Pontos marcados como aproximados devem ser confirmados no local.</p>${mapa}${legenda([[COR.roxo, 'candidata (número do ranking)'], [COR.verde, 'loja Mana Poke']])}` : '<div class="caixa"><p class="mut">Nenhuma candidata cadastrada. Adicione na aba Candidatas.</p></div>'}`, true);
      if (cands.length) { let t = ''; for (const r of R) t += `<div class="caixa"><h3>Como a nota de ${r} km foi calculada</h3>${tabelaNotas(cands, r)}</div>`; h += pagina('ranking', t + FONTES()); }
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
