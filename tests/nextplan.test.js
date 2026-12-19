"use strict";
// Objectif chiffré de la prochaine séance + plateau (13/12/2026) : double progression, +1 rep sur 2 séries par séance.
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
    addEventListener() {}, removeEventListener() {}, initAuth() {},
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("cardio.js", "utf8"), ctx, { filename: "cardio.js" });
  require("./_app").loadApp(vm, ctx);
  return (c) => vm.runInContext(c, ctx);
}
const S = (reps, feels) => ({ reps, feels });

test("+1 rep sur les 2 premières séries qui avaient de la marge ; sous le bas → d'abord tout au bas ; tout au haut → rien", () => {
  const run = load();
  const t = (p, lo, hi) => run("JSON.stringify(nxTargets(" + JSON.stringify(p) + "," + lo + "," + hi + "))");
  // 19/12 : la S2 « ok » (elle devait être dure) gagne 2 reps
  assert.deepEqual(JSON.parse(t(S([8, 8, 8, 8], ["ok", "ok", "dur", "echec"]), 8, 10)), { reps: [9, 10, 8, 8], add: 3, floor: false });
  assert.deepEqual(JSON.parse(t(S([8, 8, 8, 8], ["ok", "dur", "dur", "echec"]), 8, 10)), { reps: [9, 9, 8, 8], add: 2, floor: false });
  // 19/12 (rowing appui 45 kg) : une série après la 1re au-dessus du haut → toutes visent le haut
  assert.deepEqual(JSON.parse(t(S([10, 10, 13, 13], ["ok", "ok", "dur", "echec"]), 10, 12)), { reps: [12, 12, 12, 12], add: 4, floor: false, top: true });
  assert.deepEqual(JSON.parse(t(S([10, 10, 9, 8], ["ok", "echec", "echec", "echec"]), 8, 10)).reps, [10, 10, 10, 9]);
  assert.deepEqual(JSON.parse(t(S([8, 8, 8, 8], ["echec", "ok", "echec", "dur"]), 8, 10)).reps, [8, 10, 8, 9], "les séries avec de la marge d'abord (S2 « ok » : +2, 19/12)");
  assert.deepEqual(JSON.parse(t(S([10, 9, 8, 5], ["dur", "echec", "echec", "echec"]), 10, 12)), { reps: [10, 10, 10, 10], add: 0, floor: true });
  assert.equal(t(S([12, 12, 12, 12], ["ok", "dur", "dur", "echec"]), 10, 12), "null");
});

test("bilan : 🎯 prochaine fois, et plateau après 4 séances à la même charge sans battre le total", () => {
  const run = load();
  const ex = (date, reps) => ({ id: date, date, time: "10:00", live: { exos: [{ key: "dev_incline", status: "done", w: 24, n: 4, rHi: 10, reps: 8,
    sets: reps.map((r) => ({ w: 24, reps: r, feel: "dur" })) }] } });
  run("AS={exos:[]};asSessionDate=function(){ return '2026-12-13'; };");
  const x = "{key:'dev_incline',status:'done',n:4,reps:8,rHi:10,weight:24,w0:24,unite:'kg',sets:[{w:24,reps:8,feel:'ok'},{w:24,reps:8,feel:'ok'},{w:24,reps:8,feel:'dur'},{w:24,reps:8,feel:'echec'}]}";
  run("DB.logs=" + JSON.stringify([ex("2026-11-26", [8, 8, 8, 8])]));
  assert.match(run("asNextPlanLine(" + x + ",{suggest:0})"), /Prochaine fois.*24 kg &#xD7; 9&#xB7;10&#xB7;8&#xB7;8/);
  run("DB.logs=" + JSON.stringify([ex("2026-11-12", [8, 10, 8, 8]), ex("2026-11-20", [8, 7, 8, 8]), ex("2026-11-26", [8, 8, 8, 8])]));
  const p = run("asNextPlanLine(" + x + ",{suggest:0})");
  assert.match(p, /Plateau/);
  assert.match(p, /22 kg en 10-12 reps/);
  assert.equal(run("asNextPlanLine(" + x + ",{suggest:1})"), null, "verdict 🚀 : pas de ligne en plus");
});

// 19/12 : barème v6 de la note (dès le 21/12) — un échec en S2 et la dernière série sous la fourchette coûtent, 2 échecs avant
// la fin plafonnent l'exo à 3,5 ; les exos sans qv (séances d'avant) gardent l'ancien barème.
test("barème v6 : échec trop tôt payé, ancien barème intact sans qv", () => {
  const run = load();
  const mk = (qv) => "{key:'pecdeck',status:'done',main:true,n:4,reps:12,rHi:15,w0:54,weight:54,unite:'kg'" + (qv ? ",qv:6" : "") +
    ",sets:[{w:54,reps:11,feel:'facile'},{w:54,reps:9,feel:'echec'},{w:54,reps:9,feel:'echec'},{w:54,reps:8,feel:'echec'}]}";
  const oldS = Number(run("asScoreExoRaw(" + mk(false) + ")")), newS = Number(run("asScoreExoRaw(" + mk(true) + ")"));
  assert.ok(newS < oldS, "v6 plus sévère");
  assert.ok(newS <= 3.5);
  const ok = "{key:'dev_incline',status:'done',main:true,n:4,reps:12,rHi:15,w0:20,weight:20,unite:'kg',qv:6,sets:[{w:20,reps:12,feel:'ok'},{w:20,reps:12,feel:'dur'},{w:20,reps:12,feel:'dur'},{w:20,reps:13,feel:'echec'}]}";
  assert.equal(Number(run("asScoreExoRaw(" + ok + ")")), 5);
  assert.equal(Number(run("asNote20From([" + ok + "," + mk(true) + "],null,'2026-12-21')")) <= 17, true);
});
