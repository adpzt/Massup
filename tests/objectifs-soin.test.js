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

test("dents : 2 par jour, plafond 14 ; skincare matin / soir : 1 par jour, plafond 7 ; taie : 1 par semaine", () => {
  assert.equal(run("nutTapMax('dents')"), 14);
  assert.equal(run("nutTapMax('skinM')"), 7);
  assert.equal(run("nutTapMax('skinS')"), 7);
  assert.equal(run("nutTapMax('taie')"), 1);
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

test("jours ne contenant que skincare matin, soir ou taie : gardés", () => {
  run("DB.nutrition={}; ['skinM','skinS','taie'].forEach(function(f,i){ var d='2026-12-1'+(4+i); ensureNutriDay(d)[f]=true; pruneNutriDay(d); })");
  assert.equal(run("Object.keys(DB.nutrition).length"), 3);
});

test("Curaspot : rien avant « Je l'ai » ; un soir sur deux pendant 10 soirs, puis chaque soir", () => {
  run("todayStr=function(){return '2026-12-16';}; DB.nutrition={}; DB.profile.suppl={}; nutWeekFill('skinS','2026-12-14',2)");
  assert.equal(run("curaState()"), null);
  run("DB.profile.suppl={cura:'2026-12-16',curaB:nutWeekCount('skinS','2026-12-14')}");
  const st = () => JSON.parse(run("JSON.stringify(curaState())"));
  assert.deepEqual(st(), { n: 0, stage: 1, tonight: true, left: 10 }, "les soirs d'avant l'achat ne comptent pas");
  run("nutWeekFill('skinS','2026-12-14',3)");
  assert.deepEqual(st(), { n: 1, stage: 1, tonight: false, left: 9 });
  run("nutWeekFill('skinS','2026-12-14',7); todayStr=function(){return '2026-12-23';}; nutWeekFill('skinS','2026-12-21',4)");
  assert.equal(st().stage, 1); assert.equal(st().n, 9); assert.equal(st().tonight, false);
  run("nutWeekFill('skinS','2026-12-21',5)");
  assert.deepEqual(st(), { n: 10, stage: 2, tonight: true, left: 0 });
  run("nutWeekFill('skinS','2026-12-21',6)");
  assert.equal(st().tonight, true, "étape 2 : chaque soir");
});

test("Curaspot démarré sur un autre appareil : la fusion le garde, sans écraser une date locale", () => {
  run("DB.profile.suppl={colla:'2026-12-14'}; mergeBackupIntoDB({profile:{suppl:{colla:'2026-12-01',cura:'2026-12-18',curaB:3}}})");
  assert.deepEqual(JSON.parse(run("JSON.stringify(DB.profile.suppl)")), { colla: "2026-12-14", cura: "2026-12-18", curaB: 3 });
});

test("draps une semaine sur deux, en comptant depuis le 14/12 (changement d'heure compris)", () => {
  assert.equal(run("drapsWeek('2026-12-14')"), true);
  assert.equal(run("drapsWeek('2026-12-21')"), false);
  assert.equal(run("drapsWeek('2027-04-05')"), true);
});
