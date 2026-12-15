"use strict";
// ─────────────────────────────────────────────────────────────
// Rendu IMAGE des widgets d'écran d'accueil (15/12/2026, design « E » puis peau Premium) :
// logo MASSUP (Saira italique), phrase directe en Inter Tight 600, compteur + barre quand il a du sens (pas, séances).
// Fond = lueurs Premium figées (widget/bg/<humeur>-s|m.jpg). Rendu par Satori (mise en page → SVG) puis resvg (SVG → PNG), à 3x.
// Fichier préfixé « _ » : Vercel n'en fait pas une route.
// ─────────────────────────────────────────────────────────────
const fs = require("fs");
const path = require("path");

let X = 3; // échelle de rendu (3 = iPhone @3x ; le script envoie l'échelle exacte de l'appareil pour une image nette)
const SIZES = { s: [158, 158], m: [338, 158] };
const ROOT = path.join(__dirname, "..", "widget");
const ACCENT = { pull: "#4D9DFF", push: "#FF8452", legs: "#C97BFF", sig: "#3FD9FF", gold: "#E8B23A", run: "#5BE59B", alert: "#FF6A5A", som: "#9B8CFF", deep: "#8C8EFF" };
// Icônes au trait de la refonte Courant (sprite de design_delivery/refonte_2026-12)
const ICONS = {
  ref: '<path d="M21 12a9 9 0 1 1-2.64-6.36L21 8"/><path d="M21 3v5h-5"/>',
  dumb: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  steps: '<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0Z"/><path d="M16 17h4M4 13h4"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="5"/><path d="M8.5 11a3.5 3.5 0 0 1 7 0"/><path d="m12 11 1.6-2"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  run: '<circle cx="14.5" cy="4.5" r="1.8"/><path d="m8 21 3-6 3 2v5"/><path d="M6 11.5 9 8l4 1 2 3 3 1"/><path d="m11 15-1.5-5"/>',
  walk: '<circle cx="13" cy="4" r="1.8"/><path d="m10 21 2-6 2 2v4"/><path d="M8.5 11 10 7.5l3 .5 1.5 3.5 2 1"/><path d="m12 15-1.2-4.5"/>',
  drop: '<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15Z"/><path d="M5 19l8-8"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5.5h3V7a3 3 0 0 1-3 3M7 5.5H4V7a3 3 0 0 0 3 3"/>',
  ruler: '<rect x="2.5" y="8" width="19" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3M19 8v3"/>'
};

let FONTS = null;
function fonts() {
  if (FONTS) return FONTS;
  const f = (file) => fs.readFileSync(path.join(ROOT, "fonts", file));
  FONTS = [
    { name: "Inter Tight", data: f("InterTight-500.ttf"), weight: 500, style: "normal" },
    { name: "Inter Tight", data: f("InterTight-600.ttf"), weight: 600, style: "normal" },
    { name: "Inter Tight", data: f("InterTight-700.ttf"), weight: 700, style: "normal" },
    { name: "Saira", data: f("Saira-800i.ttf"), weight: 800, style: "italic" }
  ];
  return FONTS;
}
const BG = {};
function bg(mood, size) {
  const key = mood + "-" + size;
  if (!BG[key]) {
    const file = path.join(ROOT, "bg", key + ".jpg");
    const ok = fs.existsSync(file) ? file : path.join(ROOT, "bg", "sig-" + size + ".jpg");
    BG[key] = "data:image/jpeg;base64," + fs.readFileSync(ok).toString("base64");
  }
  return BG[key];
}
function icon(name, color, size) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.dumb}</svg>`;
  return h("img", { src: "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64"), width: size * X, height: size * X, style: { width: size * X, height: size * X } });
}
function h(type, props, ...children) {
  const kids = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  return { type, props: Object.assign({}, props, kids.length ? { children: kids.length === 1 ? kids[0] : kids } : {}) };
}
const p = (n) => n * X;
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

// ── Premium (15/12/2026) ─────────────────────────────────────
// card = { mood, title:[l1,l2], stat:{val,of,u}|null, bar:0..1|null, seg:n|undefined, foot:{ic,t,ts}|null, hero:{val,sub,at}|undefined }
// Moyen : logo + icône en haut, phrase sur UNE ligne, puis une ligne « détail | compteur » et la barre.
// Petit : même chose, phrase sur deux lignes ; « hero » (Pas) = gros chiffre.
// Le moyen est servi en COUCHES (layers) : Scriptable ramollit les grandes images (1014 px flou, 474 px net), donc le fond,
// déjà flou par nature, remplit le widget et les textes sont posés dessus en images de moins de TILE_MAX points.
const TXT = "#F5F5F7", DIM = "rgba(245,245,247,.70)", TILE_MAX = 150, BLEED = 2;
const BRAND = "linear-gradient(90deg,#71FFB4,#3FD9FF 55%,#5B7CFF)";
const box = (hh, ...c) => h("div", { style: { display: "flex", alignItems: "center", height: p(hh), flexShrink: 0, fontFamily: "Inter Tight", lineHeight: 1, whiteSpace: "pre" } }, ...c);
const text = (t, size, weight, color, hh, ls) => box(hh, h("span", { style: { fontSize: p(size), fontWeight: weight, color, letterSpacing: p(size * ls) } }, t));
const dims = (size) => (size === "s" ? { logo: 13, chip: 26, title: 25, titleH: 27, foot: 12.5, num: 15, rowH: 18 } : { logo: 15, chip: 30, title: 35, titleH: 40, foot: 14.5, num: 22, rowH: 24 });

function logoEl(d) {
  const st = { fontFamily: "Saira", fontStyle: "italic", fontWeight: 800, fontSize: p(d.logo), letterSpacing: p(-0.15), color: TXT, lineHeight: 1 };
  return box(d.chip, h("div", { style: Object.assign({ display: "flex" }, st) }, h("span", {}, "MASS"),
    h("span", { style: { backgroundImage: "linear-gradient(90deg,#71FFB4,#3FD9FF)", backgroundClip: "text", color: "transparent", paddingRight: p(1.5) } }, "UP")));
}
function chipEl(d, ic, a) {
  return h("div", { style: { display: "flex", width: p(d.chip), height: p(d.chip), borderRadius: p(d.chip / 3), alignItems: "center", justifyContent: "center", flexShrink: 0, backgroundColor: hexA(a, 0.2) } }, icon(ic, a, d.chip * 0.58));
}
const titleEl = (d, t) => text(t, d.title, 600, TXT, d.titleH, -0.018);
// Le détail descend un peu pour partager la ligne de base du compteur, plus gros que lui
const footEl = (d, t, stat) => box(d.rowH, h("span", { style: { fontSize: p(d.foot), fontWeight: 500, color: DIM, letterSpacing: p(d.foot * -0.005), position: "relative", top: p(stat ? (d.num - d.foot) * 0.364 : 0) } }, t));
function statEl(d, stat, small) {
  return box(d.rowH, h("div", { style: { display: "flex", alignItems: "baseline" } },
    h("span", { style: { fontSize: p(d.num), fontWeight: 600, color: TXT, letterSpacing: p(-d.num * 0.025) } }, stat.val),
    h("span", { style: { fontSize: p(d.foot), fontWeight: 500, color: DIM, marginLeft: p(1.5) } }, stat.of + (small ? "" : " " + stat.u))));
}
// Barre : continue (pas) ou en segments (séances : un segment = une séance)
function bars(card, W) {
  const v = Math.max(0, Math.min(1, card.bar));
  if (!card.seg) return [{ w: W, p: v > 0 ? Math.max(0.03, v) : 0 }];
  const gap = 4, n = card.seg, w = (W - gap * (n - 1)) / n, done = Math.round(v * n);
  return Array.from({ length: n }, (_, i) => ({ w, p: i < done ? 1 : 0 }));
}
function barEl(card, W, a) {
  return h("div", { style: { display: "flex", justifyContent: "space-between", width: p(W), height: p(5), flexShrink: 0 } },
    bars(card, W).map((b) => h("div", { style: { display: "flex", width: p(b.w), height: p(5), borderRadius: p(2.5), backgroundColor: "rgba(255,255,255,.16)" } },
      b.p ? h("div", { style: { width: p(b.w * b.p), height: p(5), borderRadius: p(2.5), backgroundImage: `linear-gradient(90deg,${hexA(a, 0.7)},${a})` } }) : null)));
}
const footText = (card, small) => (card.foot ? (small ? card.foot.ts || card.foot.t : card.foot.t) : null);

function element(card, size) {
  const small = size === "s", d = dims(size), [W, H] = SIZES[size], a = ACCENT[card.mood] || ACCENT.sig, IN = W - 32;
  const row = (...c) => h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", width: p(IN), flexShrink: 0 } }, ...c);
  const bar = card.bar == null ? null : h("div", { style: { display: "flex", marginTop: p(small ? 8 : 10), flexShrink: 0 } }, barEl(card, IN, a));
  let corner = chipEl(d, card.foot ? card.foot.ic : "dumb", a), body;
  if (small && card.hero) {
    if (card.hero.at) corner = text("à " + card.hero.at, 11.5, 500, DIM, d.chip, 0);
    body = [box(42, h("span", { style: { fontSize: p(40), fontWeight: 600, letterSpacing: p(-1.1), backgroundImage: BRAND, backgroundClip: "text", color: "transparent", paddingRight: p(2) } }, card.hero.val)), footEl(d, card.hero.sub)];
  } else {
    const ft = footText(card, small);
    body = [...(small ? card.title : [card.title.join(" ")]).map((l) => titleEl(d, l)),
      h("div", { style: { display: "flex", marginTop: p(small ? 3 : 2) } }, row(ft ? footEl(d, ft, card.stat) : h("div", {}), card.stat ? statEl(d, card.stat, small) : null))];
  }
  return h("div", { style: { display: "flex", position: "relative", width: p(W), height: p(H), backgroundColor: "#07080B" } },
    h("img", { src: bg(card.mood, size), width: p(W), height: p(H), style: { position: "absolute", left: 0, top: 0, width: p(W), height: p(H) } }),
    // zone de contenu posée à la main (Satori ajoute la marge intérieure à la largeur)
    h("div", { style: { display: "flex", flexDirection: "column", position: "absolute", left: p(16), top: p(14), width: p(IN), height: p(H - 30) } },
      row(logoEl(d), corner), h("div", { style: { display: "flex", flexGrow: 1 } }), ...body, bar));
}

const setScale = (scale) => { X = Math.min(4.5, Math.max(2, Number(scale) || 3)); return X; };

async function renderPng(card, size, scale) {
  const satori = require("satori").default || require("satori");
  const { Resvg } = require("@resvg/resvg-js");
  setScale(scale);
  const [W, H] = SIZES[size] || SIZES.m;
  const el = element(card, size), width = Math.round(p(W)), height = Math.round(p(H)); // construit avant tout await : X ne change pas en route
  const svg = await satori(el, { width, height, fonts: fonts() });
  return new Resvg(svg, { fitTo: { mode: "original" } }).render().asPng();
}

// Une pièce (logo, icône, texte) → image transparente au plus juste : { k:"img", w, h, d } en points
async function tile(make, hh, x) {
  const satori = require("satori").default || require("satori");
  const { Resvg } = require("@resvg/resvg-js");
  X = x; // synchrone jusqu'à la construction : deux requêtes en parallèle ne se mélangent pas
  const el = h("div", { style: { display: "flex", paddingLeft: p(BLEED), height: p(hh) } }, make());
  const H = Math.round(hh * x), svg = await satori(el, { width: Math.round(400 * x), height: H, fonts: fonts() });
  const bb = new Resvg(svg).getBBox();
  const w = Math.max(1, Math.ceil((bb.x + bb.width) / x + 0.4)), px = Math.round(w * x);
  return { k: "img", w, h: hh, d: crop(svg, 0, px, H), ink: (bb.x + bb.width) / x - BLEED };
}
function crop(svg, x0, w, H) {
  const { Resvg } = require("@resvg/resvg-js");
  return new Resvg(svg.replace(/^<svg[^>]*>/, `<svg width="${w}" height="${H}" viewBox="${x0} 0 ${w} ${H}" xmlns="http://www.w3.org/2000/svg">`)).render().asPng().toString("base64");
}
// Barre pleine largeur → deux moitiés posées bord à bord
async function barTiles(card, W, a, x) {
  const satori = require("satori").default || require("satori");
  X = x;
  const H = Math.round(5 * x), half = Math.round((W / 2) * x), el = barEl(card, W, a);
  const svg = await satori(el, { width: Math.round(W * x), height: H, fonts: fonts() });
  return [0, 1].map((i) => ({ k: "img", w: W / 2, h: 5, d: crop(svg, i * half, half, H) }));
}
// Texte : en une pièce s'il tient sous TILE_MAX, sinon coupé à l'espace le plus proche du milieu (jamais dans un mot)
async function textTiles(make, t, hh, x) {
  const one = await tile(() => make(t), hh, x);
  const spaces = [...t].map((c, i) => (c === " " ? i : -1)).filter((i) => i > 0);
  if (one.w <= TILE_MAX || !spaces.length) return [one];
  const cut = spaces.reduce((m, i) => (Math.abs(i - t.length / 2) < Math.abs(m - t.length / 2) ? i : m));
  const l = await textTiles(make, t.slice(0, cut), hh, x), r = await textTiles(make, t.slice(cut + 1), hh, x);
  const sum = (a) => a.reduce((s, n) => s + (n.k === "gap" ? n.n : n.w), 0);
  const ink = one.ink + BLEED - sum(l) - (sum(r) - (r[r.length - 1].w - BLEED - r[r.length - 1].ink));
  return [...l, { k: "gap", n: Math.round(ink) }, ...r];
}

// Widget moyen en couches : un petit plan de mise en page que le script Scriptable déroule (row, flex, gap, img)
async function renderLayers(card, scale) {
  const x = setScale(scale), d = dims("m"), a = ACCENT[card.mood] || ACCENT.sig, IN = SIZES.m[0] - 32;
  const flex = { k: "flex" }, ft = footText(card, false);
  const [logo, chip, title, foot, stat, bar] = await Promise.all([
    tile(() => logoEl(d), d.chip, x),
    tile(() => chipEl(d, card.foot ? card.foot.ic : "dumb", a), d.chip, x),
    textTiles((t) => titleEl(d, t), card.title.join(" "), d.titleH, x),
    ft ? textTiles((t) => footEl(d, t, card.stat), ft, d.rowH, x) : [],
    card.stat ? tile(() => statEl(d, card.stat, false), d.rowH, x) : null,
    card.bar == null ? null : barTiles(card, IN, a, x)
  ]);
  const rows = [
    { k: "row", c: [logo, flex, chip] }, flex,
    { k: "row", c: [...title, flex] }, { k: "gap", n: 2 },
    { k: "row", c: [...foot, flex, stat].filter(Boolean) }
  ];
  if (bar) rows.push({ k: "gap", n: 10 }, { k: "row", c: [{ k: "gap", n: BLEED }, ...bar, flex] });
  return { bg: bg(card.mood, "m").split(",")[1], pad: [14, 16 - BLEED, 16, 16], rows };
}

module.exports = { renderPng, renderLayers, element, SIZES, TILE_MAX };
