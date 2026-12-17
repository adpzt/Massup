"use strict";
// Stabilisation du 17/12/2026 au 03/01/2027 : objectifs par paliers et par date, barème de la note inchangé,
// poids jugé sur une zone, « Ton cap de la semaine » (cap.js) calculé depuis les objectifs.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

function stub() {
  return new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : stub()), apply: () => stub(), construct: () => stub() });
}
const store = {};
let NOW = "2026-12-17T09:00:00";
class FakeDate extends Date {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return new Date(NOW).getTime(); }
}
const ctx = {
  console: { ...console, warn() {} }, Date: FakeDate, JSON, Math, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  document: stub(), navigator: { userAgent: "" }, location: { search: "", hash: "" },
  fetch: () => Promise.resolve(stub()), matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, removeEventListener() {}, initAuth() {},
};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["saison.js", "cardio.js", "intake.js", "semaine.js", "cap.js"]) vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
require("./_app").loadApp(vm, ctx);
const run = (code) => JSON.parse(vm.runInContext("JSON.stringify(" + code + ")", ctx));

test("paliers : avant le 17/12 rien ne change, la sèche non plus", () => {
  const g = (d) => run(`(function(){var n=SAISON.cfg('${d}').nut;return [n.kcal.goal,n.glu.goal,n.prot.goal,n.lip.goal];})()`);
  assert.deepEqual(g("2026-12-16"), [3000, 400, 160, 75]);
  assert.deepEqual(g("2026-12-17"), [2900, 385, 160, 75]);
  assert.deepEqual(g("2026-12-20"), [2900, 385, 160, 75]);
  assert.deepEqual(g("2026-12-21"), [2800, 380, 160, 70]);
  assert.deepEqual(g("2026-12-28"), [2650, 355, 160, 65]);
  assert.deepEqual(g("2027-01-03"), [2650, 355, 160, 65]);
  assert.deepEqual(g("2027-01-04"), [2300, 275, 160, 62]);
  assert.equal(run("SAISON.cfg('2026-12-20').lbl"), "Stabilisation");
});

test("note : chaque jour jugé sur SON objectif kcal, à 200 près en stabilisation", () => {
  const ok = (d, k) => run(`SAISON.kcalOk('${d}',${k})`);
  assert.deepEqual([ok("2026-12-16", 3300), ok("2026-12-16", 2599)], [true, false], "avant le 17/12 : minimum 2 600, pas de plafond");
  assert.deepEqual([ok("2026-12-17", 2699), ok("2026-12-17", 2700), ok("2026-12-17", 3100), ok("2026-12-17", 3101)], [false, true, true, false]);
  assert.deepEqual([ok("2026-12-22", 2600), ok("2026-12-22", 3001)], [true, false]);
  assert.deepEqual([ok("2026-12-28", 2449), ok("2026-12-28", 2450), ok("2026-12-28", 2850), ok("2026-12-28", 2851)], [false, true, true, false]);
  assert.deepEqual([ok("2027-01-05", 2100), ok("2027-01-05", 2501)], [true, false], "sèche inchangée");
  assert.equal(ok("2026-12-17", null), false);
});

test("note de semaine : barème de la masse gardé, l'id de saison aussi", () => {
  for (const d of ["2026-12-14", "2026-12-21", "2026-12-28"]) {
    assert.deepEqual(run(`SAISON.cfg('${d}').note`), { kcalLo: 2600, kcalHi: null, protDay: 135 });
    assert.equal(run(`SAISON.cfg('${d}').id`), "masse");
  }
});

test("objectifs par date : un jour passé garde les siens, la moyenne de lipides est plus stricte qu'un jour seul", () => {
  assert.equal(run("INTAKE.goalAt('kcal','2026-12-10').goal"), 3000);
  assert.equal(run("INTAKE.goalAt('kcal','2026-12-22').goal"), 2800);
  assert.equal(run("INTAKE.goalAt('lip','2026-12-22').max"), 80);
  assert.equal(run("INTAKE.goalAt('lip','2026-12-22',true).max"), 70);
  assert.equal(run("WK.goalOf('kcal','2026-12-14').goal"), 2900, "le bilan ouvert le 21/12 juge la semaine du 14/12");
});

test("poids : stable dans la zone = réussi, jamais « mange plus » à 76 kg", () => {
  assert.equal(run("WK.stabPoids(76).good"), true);
  assert.equal(run("WK.stabPoids(75.5).good"), true);
  assert.equal(run("WK.stabPoids(76.9).good"), false);
  assert.match(run("WK.stabPoids(75.2).msg"), /Sous la zone/);
});

test("cap de la semaine : calculé depuis les objectifs", () => {
  const p = run("CAP.plan('2026-12-17')");
  assert.deepEqual([p.mid, p.start, p.nut.kcal.d, p.nut.lip.d, p.nut.glu.d, p.nut.prot.d], [true, true, -100, 0, -15, 0]);
  const q = run("CAP.plan('2026-12-21')");
  assert.deepEqual([q.mid, q.start, q.nut.kcal.d, q.nut.lip.d, q.step, q.steps, q.left], [false, false, -100, -5, 2, 3, 14]);
  const s = run("CAP.plan('2027-01-04')");
  assert.deepEqual([s.seche, s.start, s.nut.kcal.d, s.nut.kcal.lo, s.nut.kcal.hi], [true, true, -350, 2100, 2500]);
  assert.equal(run("CAP.plan('2027-01-11').n"), 0, "semaine sans changement");
});

test("cap : proposé le 17/12, puis après le bilan du lundi, au plus tard le mardi, une seule fois", () => {
  const k = () => run("(CAP.pending()||{}).k||null");
  NOW = "2026-12-16T09:00:00"; assert.equal(k(), null);
  NOW = "2026-12-17T09:00:00"; assert.equal(k(), "2026-12-17");
  store.massup_cap = "2026-12-17"; assert.equal(k(), null);
  NOW = "2026-12-21T09:00:00"; assert.equal(k(), null, "bilan pas encore validé");
  vm.runInContext("DB.rank=DB.rank||{};DB.rank.weekly={'2026-12-14':{v:3}}", ctx); assert.equal(k(), "2026-12-21");
  assert.equal(run("CAP.after('2026-12-14')"), true);
  assert.equal(run("CAP.after('2026-12-07')"), false);
  NOW = "2026-12-29T09:00:00"; assert.equal(k(), "2026-12-28");
  NOW = "2026-12-17T09:00:00";
});
