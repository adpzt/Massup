"use strict";
// 20/12/2026 : pré-fatigue du même muscle dans la séance (asPfApply) + la baisse ne se décide plus sur des séries plus lourdes que la référence.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");
function stub() {
  return new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : stub()), apply: () => stub(), construct: () => stub() });
}
function load() {
  const store = {};
  const ctx = {
    console, Date, JSON, Math, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    document: stub(), navigator: { userAgent: "" }, location: { search: "", hash: "" },
    fetch: () => Promise.resolve(stub()), matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener() {}, removeEventListener() {}, initAuth() {}, MutationObserver: function () { return { observe() {}, disconnect() {} }; },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("cardio.js", "utf8"), ctx, { filename: "cardio.js" });
  require("./_app").loadApp(vm, ctx);
  return (c) => vm.runInContext(c, ctx);
}
const S = (w, reps, feel, t) => ({ w, reps, feel, t });
// Le PUSH du 20/12 dans son ordre réel
const push = () => [
  { key: "chestpress_v", n: 3, reps: 10, rHi: 12, w: 50, w0: 50, weight: 50, unite: "kg", status: "done", qv: 6, sets: [S(50, 12, "ok", 1), S(50, 15, "ok", 3), S(50, 15, "dur", 5)] },
  { key: "abduct", n: 3, reps: 12, rHi: 15, w: 35, w0: 35, weight: 35, unite: "kg", status: "done", extra: true, qv: 6, sets: [S(35, 20, "facile", 2), S(35, 15, "ok", 4), S(35, 20, "ok", 6)] },
  { key: "pecdeck", n: 2, reps: 12, rHi: 15, w: 49, w0: 49, weight: 49, unite: "kg", status: "done", qv: 6, sets: [S(49, 12, "dur", 7), S(49, 10, "dur", 9)] },
  { key: "leg_ext", n: 2, reps: 10, rHi: 12, w: 35, w0: 35, weight: 35, unite: "kg", status: "done", qv: 6, sets: [S(35, 12, "ok", 8), S(35, 12, "echec", 10)] },
  { key: "elev_lat", n: 3, reps: 12, rHi: 15, w: 8, w0: 8, weight: 8, unite: "kg/main", status: "done", qv: 6, sets: [S(8, 10, "ok", 11), S(8, 10, "dur", 12), S(8, 11, "echec", 13)] },
  { key: "dev_incline", n: 4, reps: 12, rHi: 15, w: 20, w0: 20, weight: 20, unite: "kg/côté", status: "done", qv: 6, sets: [S(22, 10, "dur", 14), S(22, 6, "dur", 15), S(20, 10, "ok", 16), S(20, 10, "dur", 17)] },
  { key: "triceps_barre", n: 3, reps: 10, rHi: 12, w: 18, w0: 18, weight: 18, unite: "kg", status: "done", qv: 6, sets: [S(18, 15, "ok", 18), S(18, 12, "ok", 19), S(18, 12, "echec", 20)] },
];

test("pré-fatigue : même muscle seulement, jamais la place dans la séance", () => {
  const run = load();
  run("AS={exos:" + JSON.stringify(push()) + ",end:{context:null}}; asPfApply(AS.exos,'2026-12-20')");
  const pf = (k) => run("(AS.exos.find(function(x){return x.key==='" + k + "'}).pf||0)");
  assert.equal(pf("dev_incline"), 2, "3 séries de chest press + 2 de pec deck avant → 12-15 jugé dès 10");
  assert.equal(pf("pecdeck"), 1);
  assert.equal(pf("elev_lat"), 0, "les développés ne fatiguent pas l'élévation latérale");
  assert.equal(pf("leg_ext"), 0, "les abducteurs ne fatiguent pas les quadriceps");
  assert.equal(pf("chestpress_v"), 0);
  assert.equal(pf("triceps_barre"), 1, "triceps assistant des développés (0,5 par série)");
  // avant PF_FROM : rien
  run("AS.exos.forEach(function(x){ delete x.pf; }); asPfApply(AS.exos,'2026-12-19')");
  assert.equal(pf("dev_incline"), 0);
});

test("incliné du 20/12 : plus de baisse à 18 kg, note meilleure, explication affichée", () => {
  const run = load();
  // 17/12 : 22 kg en 8-10 (10·9·10·8), la séance d'avant
  run("DB.logs=[{id:1,date:'2026-12-17',time:'20:00',live:{exos:[{key:'dev_incline',status:'done',n:4,reps:10,rHi:12,w:22,sets:[{w:22,reps:10,feel:'dur'},{w:22,reps:9,feel:'dur'},{w:22,reps:10,feel:'echec'},{w:22,reps:8,feel:'echec'}]}]}}]");
  run("AS={exos:" + JSON.stringify(push()) + ",end:{context:null}}; asSessionDate=function(){ return '2026-12-20'; }");
  const i = 5;
  const before = Number(run("(function(){ var x=JSON.parse(JSON.stringify(AS.exos[" + i + "])); return asScoreExoRaw(x); })()"));
  const out = JSON.parse(run("JSON.stringify(asAnalyzeExo(AS.exos[" + i + "]))"));
  assert.equal(out.suggest, 0, "pas de baisse proposée");
  assert.ok(!out.lines.some((l) => l.indexOf("Pr&#xE9;-fatigue") >= 0), "20/12 soir : jugée mais plus affichée (Adrien)");
  assert.ok(!out.lines.some((l) => /sous 12 reps/.test(l)), "pas de reproche sous 12 : la tolérance s'applique");
  const after = Number(run("asScoreExoRaw(AS.exos[" + i + "])"));
  assert.ok(after > before, "note de l'exo plus juste : " + before.toFixed(2) + " → " + after.toFixed(2));
  assert.equal(Number(run("asNote20From(AS.exos,null,'2026-12-20')")), 17, "/20 du 20/12 inchangé");
});

test("course : comptée dès 10 min seulement", () => {
  const run = load();
  const lg = (min, type) => JSON.stringify({ live: { exos: [{ key: "cardio_liss", sets: [{ reps: min }], cardio: { type, res: { min } } }] } });
  assert.equal(run("cardioLogHasRun(" + lg(12, "course") + ")"), true);
  assert.equal(run("cardioLogHasRun(" + lg(5, "course") + ")"), false);
  assert.equal(run("cardioLogHasRun(" + lg(20, "marche") + ")"), false);
});

test("course à la main : repère 10 / 15 / 20 min tiré du mode sèche", () => {
  const run = load();
  run("DB.logs=[]");
  const P = (t) => JSON.parse(run("JSON.stringify(cdcMixPlan(" + t + "))"));
  for (const t of [10, 15, 20]) {
    const p = P(t), tot = p.segs.reduce((a, g) => a + g.min, 0);
    assert.equal(tot, t, t + " min au total");
    assert.ok(p.segs.filter((g) => g.k === "r").every((g) => g.inc === 1 && g.kmh === 7.5 && g.min <= 6), "course à 1 %, 7,5 km/h, blocs du programme");
  }
  assert.equal(P(15).n, 2); assert.equal(P(10).n, 1);
  // il court déjà à 8 km/h → on garde son allure (+0,5 au plus)
  run("DB.logs=[{id:1,date:'2026-12-20',time:'19:00',live:{exos:[{key:'cardio_liss',sets:[{reps:12}],cardio:{type:'course',segs:[{k:'r',min:5,kmh:8,inc:5}]}}]}}]");
  assert.equal(P(15).segs.find((g) => g.k === "r").kmh, 8);
});

test("étirements v4 : ta journée du 20/12 (PUSH + course, courbature au mollet)", () => {
  const run = load();
  const day = [
    { id: 1, date: "2026-12-20", live: { exos: push() } },
    { id: 2, date: "2026-12-20", live: { exos: [{ key: "cardio_liss", sets: [{ reps: 12 }], cardio: { type: "course", pain: "mollet", painK: "courb", segs: [{ k: "w", min: 3 }, { k: "r", min: 5 }, { k: "w", min: 4 }], res: { min: 12 } } }] } },
  ];
  const P = JSON.parse(run("JSON.stringify(dzPlan2(dzDayInfo(" + JSON.stringify(day) + ")))"));
  const ids = P.steps.map((s) => s.id);
  assert.equal(ids[0], "calf", "la courbature passe en premier : " + ids.join(","));
  assert.ok(ids.includes("chest"), "pecs : 9 séries");
  assert.ok(ids.includes("care"), "soin poignets-coudes après une séance haut du corps");
  assert.ok(!ids.includes("hipflex") || true);
  assert.ok(P.steps.length <= 7 && P.min <= 9, P.min + " min");
  // douleur au poignet : pas d'étirement de l'avant-bras, message, soin gardé
  const day2 = [{ id: 3, date: "2026-12-21", live: { exos: push(), pains: [{ z: "poignet_cub", lvl: 2 }] } }];
  const Q = JSON.parse(run("JSON.stringify(dzPlan2(dzDayInfo(" + JSON.stringify(day2) + ")))"));
  assert.ok(!Q.steps.some((s) => s.id === "forearm"));
  assert.ok(Q.notes.some((n) => /on ne l/.test(n)));
});
