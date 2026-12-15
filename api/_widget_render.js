"use strict";
// ─────────────────────────────────────────────────────────────
// Rendu IMAGE des widgets d'écran d'accueil (15/12/2026, design « E » validé par Adrien) :
// logo MASSUP (Saira italique, « UP » en dégradé), phrase directe en Inter Tight 700, une stat en haut à droite
// avec barre lumineuse quand le compteur a du sens (pas, séances), sinon une phrase avec icône au trait.
// Fond = aurore Courant figée (widget/bg/<humeur>-s|m.jpg). Rendu par Satori (mise en page → SVG) puis resvg (SVG → PNG), à 3x.
// Fichier préfixé « _ » : Vercel n'en fait pas une route.
// ─────────────────────────────────────────────────────────────
const fs = require("fs");
const path = require("path");

let X = 3; // échelle de rendu (3 = iPhone @3x ; le script envoie l'échelle exacte de l'appareil pour une image nette)
const SIZES = { s: [158, 158], m: [338, 158] };
const ROOT = path.join(__dirname, "..", "widget");
const ACCENT = { pull: "#4D9DFF", push: "#FF8452", legs: "#C97BFF", sig: "#3FD9FF", gold: "#E8B23A", run: "#9BE15A", alert: "#FF6A5A", som: "#9B8CFF", deep: "#8C8EFF" };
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

// card = { mood, title: [ligne, ligne], stat: {val, of, u} | null, bar: 0..1 | null, foot: {ic, t, ts} | null }
function element(card, size) {
  const small = size === "s";
  const [W, H] = SIZES[size];
  const a = ACCENT[card.mood] || ACCENT.sig;
  const showFoot = card.foot && (!small || card.bar == null);
  const logo = h("div", { style: { display: "flex", fontFamily: "Saira", fontStyle: "italic", fontWeight: 800, fontSize: p(small ? 13 : 14), letterSpacing: p(-0.15), color: "#F5F5F7", lineHeight: 1 } },
    h("span", {}, "MASS"),
    h("span", { style: { backgroundImage: "linear-gradient(90deg,#71FFB4,#3FD9FF 50%,#5B7CFF)", backgroundClip: "text", color: "transparent" } }, "UP"));
  const stat = card.stat ? h("div", { style: { display: "flex", flexDirection: "column", alignItems: "flex-end", position: "absolute", right: 0, top: p(-2) } },
    h("div", { style: { display: "flex", alignItems: "flex-end", fontFamily: "Inter Tight", lineHeight: 1 } },
      h("span", { style: { fontSize: p(small ? 16 : 22), fontWeight: 600, letterSpacing: p(small ? -0.5 : -0.9), color: "#F5F5F7" } }, card.stat.val),
      card.stat.of ? h("span", { style: { fontSize: p(small ? 10 : 13), fontWeight: 500, color: "rgba(245,245,247,.55)", marginLeft: p(1), marginBottom: p(1) } }, card.stat.of) : null),
    small ? null : h("span", { style: { fontSize: p(10.5), fontWeight: 500, color: "rgba(245,245,247,.62)", marginTop: p(3), fontFamily: "Inter Tight" } }, card.stat.u)) : null;
  const titleSize = small ? 23 : 29;
  const title = h("div", { style: { display: "flex", flexShrink: 0, flexDirection: "column", fontFamily: "Inter Tight", fontWeight: 700, fontSize: p(titleSize), letterSpacing: p(-titleSize * 0.045), lineHeight: 1, color: "#F5F5F7" } },
    card.title.map((l) => h("span", { style: { lineHeight: 1, height: p(titleSize) } }, l)));
  const bar = card.bar == null ? null : h("div", { style: { display: "flex", flexShrink: 0, marginTop: p(11), height: p(5), borderRadius: p(3), backgroundColor: "rgba(255,255,255,.14)", width: "100%" } },
    h("div", { style: { width: Math.max(4, Math.round(Math.min(1, card.bar) * 100)) + "%", height: "100%", borderRadius: p(3), backgroundImage: `linear-gradient(90deg,${hexA(a, 0.55)},${a})`, boxShadow: `0 0 ${p(10)}px ${a}` } }));
  const foot = showFoot ? h("div", { style: { display: "flex", flexShrink: 0, alignItems: "center", marginTop: p(card.bar == null ? 8 : 7), fontFamily: "Inter Tight", fontWeight: 500, fontSize: p(small ? 11.5 : 12.5), color: "rgba(245,245,247,.8)" } },
    icon(card.foot.ic, a, small ? 13 : 14),
    h("span", { style: { marginLeft: p(6) } }, small ? (card.foot.ts || card.foot.t) : card.foot.t)) : null;
  return h("div", { style: { display: "flex", position: "relative", width: p(W), height: p(H), backgroundColor: "#06080F" } },
    h("img", { src: bg(card.mood, size), width: p(W), height: p(H), style: { position: "absolute", left: 0, top: 0, width: p(W), height: p(H) } }),
    // zone de contenu posée à la main (Satori ajoute la marge intérieure à la largeur)
    h("div", { style: { display: "flex", flexDirection: "column", position: "absolute", left: p(16), top: p(16), width: p(W - 32), height: p(H - 31) } },
      h("div", { style: { display: "flex", flexShrink: 0 } }, logo),
      stat,
      h("div", { style: { display: "flex", flexGrow: 1 } }),
      title, bar, foot));
}

async function renderPng(card, size, scale) {
  const satori = require("satori").default || require("satori");
  const { Resvg } = require("@resvg/resvg-js");
  X = Math.min(4.5, Math.max(2, Number(scale) || 3));
  const [W, H] = SIZES[size] || SIZES.m;
  const el = element(card, size), width = Math.round(p(W)), height = Math.round(p(H)); // construit avant tout await : X ne change pas en route
  const svg = await satori(el, { width, height, fonts: fonts() });
  return new Resvg(svg, { fitTo: { mode: "original" } }).render().asPng();
}

module.exports = { renderPng, element, SIZES };
