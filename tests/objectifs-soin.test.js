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

test("gels : rien avant « Je l'ai » ; adapalène 1 soir sur 2, puis chaque soir, puis Cutacnyl 1 matin sur 2, puis chaque matin", () => {
  run("todayStr=function(){return '2026-12-17';}; DB.nutrition={}; DB.profile.suppl={cura:'2026-12-16',curaB:0}; nutWeekFill('skinS','2026-12-14',2); nutWeekFill('skinM','2026-12-14',3)");
  assert.equal(run("gelsState()"), null, "l'ancien Curaspot ne démarre rien");
  run("DB.profile.suppl={gels:'2026-12-17',gelsS:2,gelsM:3}");
  const st = () => JSON.parse(run("JSON.stringify(gelsState())"));
  const at = (day, weeks) => { run("todayStr=function(){return '" + day + "';}"); weeks.forEach(([f, w, n]) => run(`nutWeekFill('${f}','${w}',${n})`)); return st(); };
  assert.deepEqual(st(), { n: 0, stage: 1, soir: true, matin: false, left: 14 }, "les soirs d'avant l'achat ne comptent pas");
  assert.deepEqual(at("2026-12-18", [["skinS", "2026-12-14", 3]]), { n: 1, stage: 1, soir: false, matin: false, left: 13 });
  assert.deepEqual(at("2026-12-31", [["skinS", "2026-12-14", 7], ["skinS", "2026-12-21", 7], ["skinS", "2026-12-28", 2]]), { n: 14, stage: 2, soir: true, matin: false, left: 14 });
  assert.equal(at("2027-01-01", [["skinS", "2026-12-28", 3]]).soir, true, "étape 2 : chaque soir");
  let s = at("2027-01-14", [["skinS", "2026-12-28", 7], ["skinS", "2027-01-04", 7], ["skinS", "2027-01-11", 2], ["skinM", "2026-12-14", 3]]);
  assert.deepEqual(s, { n: 28, stage: 3, soir: true, matin: true, left: 14 });
  assert.equal(at("2027-01-14", [["skinM", "2027-01-11", 1]]).matin, false, "étape 3 : un matin sur deux");
  assert.equal(at("2027-01-14", [["skinM", "2027-01-11", 2]]).matin, true);
  s = at("2027-01-28", [["skinS", "2027-01-11", 7], ["skinS", "2027-01-18", 7], ["skinS", "2027-01-25", 2], ["skinM", "2027-01-11", 1]]);
  assert.deepEqual(s, { n: 42, stage: 4, soir: true, matin: true, left: 0 }, "étape 4 : chaque matin");
});

test("gels démarrés sur un autre appareil : la fusion les garde, sans écraser une date locale", () => {
  run("DB.profile.suppl={colla:'2026-12-14'}; mergeBackupIntoDB({profile:{suppl:{colla:'2026-12-01',gels:'2026-12-18',gelsS:3,gelsM:4}}})");
  assert.deepEqual(JSON.parse(run("JSON.stringify(DB.profile.suppl)")), { colla: "2026-12-14", gels: "2026-12-18", gelsS: 3, gelsM: 4 });
});

test("produits achetés le 17/12 : une seule fois, soirs d'avant exclus, dates existantes gardées, rien sur base vide", () => {
  run("localStorage.removeItem('massup_skinSeed1217'); todayStr=function(){return '2026-12-17';}; DB.nutrition={}; DB.logs=[]; DB.profile.suppl={spf:'2026-12-16'}; nutWeekFill('skinS','2026-12-14',1); nutWeekFill('skinM','2026-12-14',2)");
  assert.equal(run("skinSeed1217()"), undefined, "base vide : rien");
  run("DB.logs=[{id:1,date:'2026-12-15',sessions:['s2']}]; skinSeed1217()");
  assert.deepEqual(JSON.parse(run("JSON.stringify(DB.profile.suppl)")), { spf: "2026-12-16", gels: "2026-12-17", gelsS: 1, gelsM: 2, hydra: "2026-12-17" });
  assert.equal(run("gelsState().soir"), true, "premier soir avec Différine");
  assert.equal(run("skinSeed1217()"), undefined, "une seule fois");
});

test("draps une semaine sur deux, en comptant depuis le 14/12 (changement d'heure compris)", () => {
  assert.equal(run("drapsWeek('2026-12-14')"), true);
  assert.equal(run("drapsWeek('2026-12-21')"), false);
  assert.equal(run("drapsWeek('2027-04-05')"), true);
});
