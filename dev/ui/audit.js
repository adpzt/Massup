// Audit exécuté DANS la page (page.evaluate) : contraste WCAG AA + débordements, sur la zone visible.
// Repris de l'audit du mode clair du 07/10/2026, complété par la détection de débordement.
module.exports = function audit() {
  const W = innerWidth, H = innerHeight;
  function parse(c) { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
  function over(t, b) { const a = t.a + b.a * (1 - t.a); if (!a) return { r: 0, g: 0, b: 0, a: 0 }; return { r: (t.r * t.a + b.r * b.a * (1 - t.a)) / a, g: (t.g * t.a + b.g * b.a * (1 - t.a)) / a, b: (t.b * t.a + b.b * b.a * (1 - t.a)) / a, a }; }
  function lum(c) { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); }
  function ratio(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05); }
  function layer(el) {
    const cs = getComputedStyle(el); let col = parse(cs.backgroundColor) || { r: 0, g: 0, b: 0, a: 0 };
    if (cs.backgroundImage && cs.backgroundImage.includes('gradient')) {
      const gs = (cs.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(parse).filter(Boolean);
      if (gs.length) { const n = gs.length, s = gs.reduce((a, g) => ({ r: a.r + g.r, g: a.g + g.g, b: a.b + g.b, a: a.a + g.a }), { r: 0, g: 0, b: 0, a: 0 }); col = over({ r: s.r / n, g: s.g / n, b: s.b / n, a: Math.min(1, s.a / n) }, col); }
    }
    return col;
  }
  function bgOf(el) {
    const L = []; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const l = layer(e); if (l.a > 0) L.push(l); if (l.a >= .98) break; }
    let base = parse(getComputedStyle(document.body).backgroundColor);
    if (!base || base.a < 1) base = matchMedia('(prefers-color-scheme: dark)').matches ? { r: 11, g: 13, b: 18, a: 1 } : { r: 238, g: 241, b: 246, a: 1 };
    for (let i = L.length - 1; i >= 0; i--) base = over(L[i], base); return base;
  }
  function sel(el) {
    const one = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
    return (el.parentElement ? one(el.parentElement) + ' > ' : '') + one(el);
  }
  function visible(el, r) {
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > H) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    let op = 1; for (let e = el; e && e.nodeType === 1; e = e.parentElement) op *= +getComputedStyle(e).opacity;
    return op >= .05 ? op : false;
  }
  // un ancêtre qui coupe ou fait défiler horizontalement = débordement voulu (carrousel, puces)
  function clippedX(el) { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o !== 'visible') return true; } return false; }

  const contrast = [], overflow = [], clipped = [], seen = new Set();
  if (document.documentElement.scrollWidth > W + 1) overflow.push({ sel: 'html', why: 'défilement horizontal de la page : largeur ' + document.documentElement.scrollWidth + ' px > ' + W + ' px' });
  document.querySelectorAll('body *').forEach(el => {
    if (/^(SCRIPT|STYLE|svg|path|BR|OPTION)$/.test(el.tagName)) return;
    const r = el.getBoundingClientRect(); const op = visible(el, r); if (!op) return;
    const cs = getComputedStyle(el);
    const txt = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').trim();
    // Débordement hors de l'écran
    if ((r.right > W + 1 || r.left < -1) && cs.position !== 'fixed' && !clippedX(el) && !/translate|matrix/.test(cs.transform)) {
      const k = 'o' + sel(el); if (!seen.has(k)) { seen.add(k); overflow.push({ sel: sel(el), why: 'sort de l’écran (' + Math.round(r.left) + '→' + Math.round(r.right) + ' px)', txt: txt.slice(0, 30) }); }
    }
    // Débordement de son conteneur (carte, bouton…) : texte ou bouton qui dépasse d'un parent qui a un fond ou une bordure
    if ((txt || el.tagName === 'BUTTON') && cs.position !== 'absolute' && cs.position !== 'fixed') {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const ps = getComputedStyle(p); const boxed = (parse(ps.backgroundColor) || { a: 0 }).a > 0 || parseFloat(ps.borderLeftWidth) > 0 || ps.backgroundImage !== 'none';
        if (ps.overflowX !== 'visible') break; // ancêtre qui défile ou coupe (puces, carrousel) : débordement voulu
        if (!boxed) continue;
        const pr = p.getBoundingClientRect();
        if (r.right > pr.right + 2 || r.left < pr.left - 2) { const k = 'c' + sel(el); if (!seen.has(k)) { seen.add(k); overflow.push({ sel: sel(el), why: 'dépasse de son conteneur ' + sel(p).split(' > ').pop() + ' de ' + Math.round(Math.max(r.right - pr.right, pr.left - r.left)) + ' px', txt: txt.slice(0, 30) }); } }
        break;
      }
    }
    if (!txt) return;
    // Texte coupé sans points de suspension
    // (16/12) un reflet animé (::after en translateX) gonfle scrollWidth : on mesure le texte lui-même
    const tr = document.createRange(); tr.selectNodeContents(el); const tb = tr.getBoundingClientRect();
    if (cs.overflowX !== 'visible' && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && (tb.right > r.right + 1 || tb.left < r.left - 1)) {
      const k = 't' + sel(el); if (!seen.has(k)) { seen.add(k); clipped.push({ sel: sel(el), txt: txt.slice(0, 40) }); }
    }
    // Contraste (l'élément doit être au premier plan à son centre)
    if (r.right < 0 || r.left > W) return;
    const cx = Math.min(W - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(H - 1, Math.max(0, r.top + Math.min(r.height / 2, 10)));
    const top = document.elementFromPoint(cx, cy); if (top && !(el.contains(top) || top.contains(el))) return;
    let fg = parse(cs.color); if (!fg) return;
    const fill = parse(cs.webkitTextFillColor); if (fill && fill.a === 0) return; // texte en dégradé : non mesurable
    const bg = bgOf(el); fg = over({ ...fg, a: fg.a * op }, bg);
    const cr = ratio(fg, bg), fs = parseFloat(cs.fontSize);
    const need = (fs >= 24 || (fs >= 18.66 && +cs.fontWeight >= 700)) ? 3 : 4.5;
    if (cr < need) { const k = 'k' + sel(el) + cs.color; if (seen.has(k)) return; seen.add(k);
      contrast.push({ ratio: +cr.toFixed(2), need, sel: sel(el), txt: txt.slice(0, 40), color: cs.color, bg: `rgb(${bg.r | 0},${bg.g | 0},${bg.b | 0})`, fs: cs.fontSize }); }
  });
  // ── Premium (16/12, Adrien : textes posés l'un sur l'autre et croix décentrées, passés inaperçus) ──
  const overlap = [], center = [];
  if (document.documentElement.classList.contains('da-courant')) {
    const T = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      if (!n.nodeValue.trim()) continue; const el = n.parentElement; if (!el || el.closest('script,style,svg,option,.bnav,[aria-hidden="true"]')) continue;
      const g = document.createRange(); g.selectNodeContents(n);
      for (const r of g.getClientRects()) {
        if (r.width < 3 || r.height < 3 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W || !visible(el, r)) continue;
        // ligne coupée par un ancêtre qui défile / masque : on ne garde que la partie visible
        let b = { l: r.left, t: r.top + r.height * .18, r: r.right, b: r.bottom - r.height * .18 };
        for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const q = e.getBoundingClientRect(); b = { l: Math.max(b.l, q.left), t: Math.max(b.t, q.top), r: Math.min(b.r, q.right), b: Math.min(b.b, q.bottom) }; } }
        if (b.r - b.l > 2 && b.b - b.t > 2) T.push({ n, el, b, txt: n.nodeValue.trim() });
      }
    }
    const opaqueUpTo = (el, stop) => { for (let e = el; e && e !== stop && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (layer(e).a > .55 || cs.position === 'fixed' || cs.position === 'sticky' || (cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none') return true; } return false; };
    for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
      const a = T[i], c = T[j]; if (a.n === c.n) continue;
      const w = Math.min(a.b.r, c.b.r) - Math.max(a.b.l, c.b.l), h = Math.min(a.b.b, c.b.b) - Math.max(a.b.t, c.b.t); if (w < 3 || h < 3) continue;
      let com = a.el; while (com && !com.contains(c.el)) com = com.parentElement;
      if (opaqueUpTo(a.el, com) || opaqueUpTo(c.el, com)) continue; // l'un recouvre l'autre avec un fond : voulu
      const k = 'v' + sel(a.el) + sel(c.el); if (seen.has(k)) continue; seen.add(k);
      overlap.push({ sel: sel(a.el), txt: a.txt.slice(0, 28) + ' ✕ ' + c.txt.slice(0, 28) });
    }
    document.querySelectorAll('button,[role="button"]').forEach(b => {
      const r = b.getBoundingClientRect(); if (r.width > 76 || Math.abs(r.width - r.height) > 8 || !visible(b, r)) return;
      const svg = [...b.querySelectorAll('svg')].filter(s => s.getBoundingClientRect().width > 4), t = b.textContent.trim(); let q = null;
      if (!t && svg.length === 1) q = svg[0].getBoundingClientRect();
      else if (t.length === 1 && !svg.length) { const g = document.createRange(); g.selectNodeContents(b); q = g.getBoundingClientRect(); }
      if (!q || q.width < 2) return; const dx = (q.left + q.right - r.left - r.right) / 2, dy = (q.top + q.bottom - r.top - r.bottom) / 2;
      if (Math.abs(dx) > 1.5 || Math.abs(dy) > 2.5) { const k = 'm' + sel(b); if (seen.has(k)) return; seen.add(k); center.push({ sel: sel(b), txt: 'décalage ' + dx.toFixed(1) + ' / ' + dy.toFixed(1) + ' px' }); }
    });
  }
  return { contrast: contrast.sort((a, b) => a.ratio - b.ratio), overflow, clipped, overlap, center };
};
