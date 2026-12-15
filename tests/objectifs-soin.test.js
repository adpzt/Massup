"use strict";
// 16/12/2026 (demandes d'Adrien) : objectifs « Soin » (skincare 1/j, dents 2/j), jour gardé même s'il ne contient
// que du soin, et « jour de shaker » = lait ET collagène depuis qu'il n'y a plus de compteur « Shaker ».
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");
function stub() {
  return new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : stub()), apply: () => stub(), construct: () => stub() });
}
const store = {};
const ctx = {
  console, Date, JSON, Math, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
  document: stub(), navigator: { userAgent: "" }, location: { search: "", hash: "" },
  fetch: () => Promise.resolve(stub()), matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, removeEventListener() {}, initAuth() {},
};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["saison.js", "cardio.js"]) vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
require("./_app").loadApp(vm, ctx);
const run = (c) => vm.runInContext(c, ctx);
run("saveDB=function(){}; showToast=function(){}; renderBilanWeekNut=function(){}; DB.nutrition={}; DB.profile=DB.profile||{};");

test("dents : 2 par jour, plafond 14 ; skincare : 1 par jour, plafond 7", () => {
  assert.equal(run("nutTapMax('dents')"), 14);
  assert.equal(run("nutTapMax('skin')"), 7);
  assert.equal(run("nutTapMax('maison')"), 14);
  assert.equal(run("nutTapMax('run')"), 3);
  run("DB.nutrition={}; nutWeekFill('dents','2026-12-14',5)");
  assert.equal(run("nutWeekCount('dents','2026-12-14')"), 5);
  assert.equal(run("DB.nutrition['2026-12-14'].dents"), 2);
});

test("un jour qui ne contient que du soin n'est pas effacé", () => {
  run("DB.nutrition={}; ensureNutriDay('2026-12-15').skin=true; ensureNutriDay('2026-12-16').dents=1; pruneNutriDay('2026-12-15'); pruneNutriDay('2026-12-16')");
  assert.equal(run("DB.nutrition['2026-12-15'].skin"), true);
  assert.equal(run("DB.nutrition['2026-12-16'].dents"), 1);
});

test("jour de shaker = lait ET collagène, dès que les deux sont activés (04/01)", () => {
  run("DB.profile.suppl={lait:'2026-12-20',colla:'2026-12-14'}; DB.nutrition={}; nutWeekFill('lait','2027-01-04',5); nutWeekFill('colla','2027-01-04',6)");
  assert.equal(run("shakerWeekDays('2027-01-04')"), 5);
  run("DB.nutrition={}; nutWeekFill('lait','2026-12-21',5); nutWeekFill('colla','2026-12-21',6)");
  assert.equal(run("shakerWeekDays('2026-12-21')"), 0, "avant le 04/01, hors note : rien ne change");
  run("DB.nutrition={}; nutWeekFill('shaker','2027-01-04',7)");
  assert.equal(run("shakerWeekDays('2027-01-04')"), 7, "l'ancien compteur compte toujours");
});

test("carte du jour : alternance PUSH / PULL, un LEGS au milieu ne la change pas (même règle que le widget)", () => {
  const L = (a) => run("DB.logs=" + JSON.stringify(a) + "; dacNextSid('2026-12-17')");
  assert.equal(L([{ date: "2026-12-14", sessions: ["s1"] }]), "s2");
  assert.equal(L([{ date: "2026-12-14", sessions: ["s1"] }, { date: "2026-12-15", sessions: ["s3"] }]), "s2");
  assert.equal(L([{ date: "2026-12-14", sessions: ["s1"] }, { date: "2026-12-16", sessions: ["s2"] }]), "s1");
  assert.equal(L([]), "s1");
});

test("les deux fausses séances du 16/12 partent avec leur tombstone, rien d'autre", () => {
  run("localStorage.removeItem('massup_purgeTest1216'); DB.deletedLogs=[]; DB.logs=[{id:1797359851497,date:'2026-12-15',sessions:['s2']},{id:1797376408963,date:'2026-12-16',sessions:[]},{id:'1797376704215',date:'2026-12-16',sessions:['s1']}];"
    +"DB.painLog=[{date:'2026-12-15',level:2,zones:['coude'],byLog:{'1797359851497':{level:2}}},{date:'2026-12-16',level:0,zones:[],note:'',byLog:{'1797376408963':{level:0},'1797376704215':{level:0}}}];");
  assert.equal(run("purgeTest1216()"), 2);
  assert.equal(run("DB.logs.length"), 1);
  assert.equal(run("DB.painLog.length"), 1);
  assert.equal(run("DB.deletedLogs.length"), 2);
  assert.equal(run("purgeTest1216()"), undefined, "une seule fois");
});

test("créatine : −3 par jour sans prise, +4 net avec 5 g", () => {
  run("DB.profile.creaStart={date:'2026-12-01',pct:50}; DB.nutrition={}; ensureNutriDay('2026-12-02').crea=0; ensureNutriDay('2026-12-03').crea=5;");
  assert.equal(run("Math.round(CREA.LOSS)"), 3);
  assert.equal(run("Math.round(creaGain(5)-CREA.LOSS)"), 4);
  assert.equal(run("Math.round(creaGain(10)-CREA.LOSS)"), 9);
});
