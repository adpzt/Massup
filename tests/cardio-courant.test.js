"use strict";
// Cardio du LiveUp en DA « Courant » (16/12/2026) : la saisie libre ajoute des champs OPTIONNELS dans x.cardio
// (out, kmM, hrMax, cad, dplusM, vmax, rpe, pain) — aucun nouveau champ de premier niveau dans DB.
// On vérifie qu'ils survivent à la fusion (mergeBackupIntoDB, tombstones compris), qu'ils sont lus par les calculs
// et l'export, et qu'ils ne changent rien au programme course (runPlanState).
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
  vm.runInContext("asRender=function(){};asSave=function(){};getProfileBodyWeight=function(){return 75;};", ctx);
  return (code, vars) => { Object.assign(ctx, vars || {}); return JSON.parse(vm.runInContext("JSON.stringify(" + code + ")", ctx)); };
}
const STRAVA = { type: "course", out: 1, kmM: 3.1, segs: [{ min: 20, kmh: 9.3, inc: 0 }], hr: 152, hrMax: 174, cad: 162, dplusM: 24, vmax: 11.2, kcalM: 248, rpe: 7, pain: "genou",
  res: { min: 20, km: 3.1, dplus: 24, kcal: 248, kcalEst: 300, kmh: 9.3 } };
const logOf = (id, cardio) => ({ id, date: "2026-12-15", time: "18:30", sessions: ["exo:cardio_liss"], live: { exos: [{ key: "cardio_liss", sets: [{ reps: 20, feel: "dur" }], cardio }] } });

test("fusion : une saisie dehors arrive entière (champs Strava gardés), une séance supprimée ne revient pas", () => {
  const run = load();
  const out = run("(function(){DB.logs=[];DB.deletedLogs=['902'];mergeBackupIntoDB({logs:[__a,__b]});return DB.logs;})()",
    { __a: logOf(901, STRAVA), __b: logOf(902, STRAVA) });
  assert.equal(out.length, 1, "tombstone respecté");
  assert.deepEqual(out[0].live.exos[0].cardio, STRAVA);
});

test("calculs : dehors → distance et D+ saisis ; tapis inchangé (D+ par la pente, pas de champ dehors)", () => {
  const run = load();
  const c = run("(function(){var c={type:'course',out:1,kmM:3.1,dplusM:24,segs:[{min:20,kmh:8,inc:1}]};cdcSyncOut(c);return {r:cardioCalc(c,75),s:c.segs[0]};})()");
  assert.equal(c.r.km, 3.1);
  assert.equal(c.r.dplus, 24);
  assert.equal(c.s.inc, 0);
  const t = run("cardioCalc({type:'course',segs:[{min:10,kmh:6,inc:5}]},75)");
  assert.equal(t.km, 1);
  assert.equal(t.dplus, 50);
  assert.equal(run("cardioName({type:'course',out:1})"), "Course dehors");
  assert.equal(run("cardioName({type:'marche'})"), "Marche tapis");
});

test("effort perçu 1-10 → ressenti de la série (1-3 facile · 4-6 correct · 7-10 dur), douleur et lieu optionnels", () => {
  const run = load();
  const r = run("(function(){AS={exos:[{key:'cardio_liss',sets:[],cardio:{type:'course',free:1,segs:[{min:20,kmh:8,inc:1}]}}],cur:0};var o=[];"
    + "[2,5,8].forEach(function(v){cdcRpe(v);o.push(AS.exos[0].cardio.feel);});cdcPain('tibia');var p1=AS.exos[0].cardio.pain;cdcPain('');"
    + "cdcWhere(1);var w=AS.exos[0].cardio.out;cdcWhere(0);return {o:o,p1:p1,p2:AS.exos[0].cardio.pain||null,w:w,w2:AS.exos[0].cardio.out||null,rpe:AS.exos[0].cardio.rpe};})()");
  assert.deepEqual(r.o, ["facile", "ok", "dur"]);
  assert.equal(r.rpe, 8);
  assert.equal(r.p1, "tibia");
  assert.equal(r.p2, null);
  assert.equal(r.w, 1);
  assert.equal(r.w2, null);
});

test("programme course : une course libre (tapis ou dehors) ne fait pas avancer la séance du programme", () => {
  const run = load();
  const n = run("(function(){DB.logs=[__a];return runPlanState().n;})()", { __a: logOf(903, STRAVA) });
  assert.equal(n, 1);
});

test("export coach : FC max, cadence, douleur et effort perçu remplis pour une saisie dehors", () => {
  const run = load();
  const rows = run("cardioExportRows([__a],function(s){return s;},function(v){return Math.round(v*10)/10;})", { __a: logOf(904, STRAVA) });
  assert.equal(rows.length, 1);
  const r = rows[0];
  assert.equal(r[2], "Cardio · Course dehors");
  assert.equal(r[3], 3.1);
  assert.equal(r[8], 24);
  assert.equal(r[10], 174);
  assert.equal(r[11], 162);
  assert.equal(r[14], "Genou");
  assert.match(r[16], /effort perçu 7\/10/);
});

test("« Course enregistrée » : rien avant les questions de fin, un seul message une fois le log sauvé", () => {
  const run = load();
  const r = run("(function(){var t=[];showToast=function(m){t.push({m:m,logs:DB.logs.length});};saveDB=function(){};DB.logs=[];"
    + "function go(type){AS={createdTs:Date.now(),startTs:Date.now()-18e5,step:'exo',exos:[asMakeExo('cardio_liss',false)],cur:0,setIdx:1,phase:'work',end:{},applied:[],sid:null,stype:'bonus'};"
    + "AS.exos[0].cardio={type:type,free:1,segs:[{min:20,kmh:8,inc:1}],feel:'ok'};asCardioDone();var o={step:AS.step,avant:t.length};asSaveAndReport();asSaveAndReport();o.apres=t.slice();t.length=0;return o;}"
    + "return {course:go('course'),marche:go('marche')};})()");
  assert.equal(r.course.step, "end");
  assert.equal(r.course.avant, 0, "aucun message tant que les questions sont affichées");
  assert.equal(r.course.apres.length, 1);
  assert.match(r.course.apres[0].m, /Course enregistr/);
  assert.equal(r.course.apres[0].logs, 1, "le log existe déjà quand le message part");
  assert.equal(r.marche.avant + r.marche.apres.length, 0, "une marche n'annonce pas une course");
});

// 17/12 (Adrien) : marche + course sur tapis, hors programme
const MIX = { type: "course", segs: [{ k: "w", min: 5, kmh: 5, inc: 5 }, { k: "r", min: 3, kmh: 7, inc: 5 }, { k: "w", min: 2, kmh: 5, inc: 5 }], kmM: 0.92, kcalM: 78, rpe: 5 };
test("marche + course hors programme : distance et calories de la machine, nom, détail, programme intact", () => {
  const run = load();
  const r = run("cardioCalc(__m,75)", { __m: MIX });
  assert.equal(r.min, 10); assert.equal(r.km, 0.92); assert.equal(r.kcal, 78);
  assert.equal(run("cardioCalc(Object.assign({},__m,{kmM:null}),75).km"), 0.93, "sans la machine : estimée par les blocs");
  assert.equal(run("cardioName(__m)"), "Marche + course tapis");
  assert.match(run("cardioSegsTxt(__m)"), /5 min de marche .*3 min de course/);
  assert.equal(run("cardioName({type:'course',plan:{n:1},segs:__m.segs})"), "Course tapis", "le programme garde son nom");
  run("(function(){DB.logs=[__l];return 1;})()", { __l: logOf(950, MIX) });
  assert.equal(run("runPlanState().n"), 1); assert.equal(run("runPlanState().done"), 0);
  assert.equal(run("cardioLogHasRun(__l)"), true);
  assert.deepEqual(run("cardioMixStart()"), MIX.segs, "la prochaine fois part des derniers blocs");
});
test("marche + course : ajouter, retirer, que de la marche = marche, aller-retour entre les modes", () => {
  const run = load();
  const r = run("(function(){cdcOn=function(){return true;};DB.logs=[];AS={exos:[{key:'cardio_liss',sets:[]}],cur:0};var x=AS.exos[0],o={};cardioEnsure(x);cdcPick('mix');o.n0=x.cardio.segs.length;"
    + "cdcMixAdd('r');o.k=x.cardio.segs[3].k;o.v=x.cardio.segs[3].kmh;cdcDelSeg(3);cdcInput(-1,'kmM','0,92');cdcPick('');cdcPick('mix');o.km=x.cardio.kmM;"
    + "cdcDelSeg(1);o.t=x.cardio.type;o.nm=cardioName(x.cardio);cdcPick('');cdcPick('course');o.c=[x.cardio.type,x.cardio.segs.length,x.cardio.segs[0].k||null,x.cardio.kmM];"
    + "cdcPick('mix');cdcInput(-1,'kmM','0,92');asRunPlanLoad(1);o.p=[x.cardio.kmM,cardioName(x.cardio)];return o;})()");
  assert.equal(r.n0, 3); assert.equal(r.k, "r"); assert.equal(r.v, 7); assert.equal(r.km, 0.92, "saisie gardée");
  assert.equal(r.t, "marche"); assert.equal(r.nm, "Marche tapis");
  assert.deepEqual(r.c, ["course", 1, null, null]);
  assert.deepEqual(r.p, [null, "Course tapis"], "la distance saisie ne déborde pas sur le programme");
});
test("historique d'un exo : toutes les séances avec leurs séries, puis les charges d'avant (reps non notées)", () => {
  const run = load();
  const L = (id, date, w, n) => ({ id, date, time: "18:00", live: { exos: [{ key: "pecdeck", w, sets: n.map((r) => ({ reps: r, feel: "dur" })) }] } });
  const h = run("(function(){DB.logs=__h;DB.weights.pecdeck=[{date:'2026-02-28',val:14},{date:'2026-08-20',val:20},{date:'2026-11-16',val:18}];return exoHistory('pecdeck');})()",
    { __h: [L(1, "2026-08-20", 20, [10, 10]), L(2, "2026-12-13", 18, [12, 12, 10]), L(3, "2026-12-14", 18, [])] });
  assert.deepEqual(h.rows.map((r) => [r.d, r.w, r.sets.length]), [["2026-12-13", 18, 3], ["2026-08-20", 20, 2]]);
  assert.deepEqual(h.old.map((a) => a.val), [14]);
});

test("17/12 corde : > 18 kg et séance du jour hors records et historique, référence 16 kg, bilans et notes intacts, rien sur une base vide", () => {
  const run = load();
  const L = (id, date, w) => ({ id, date, time: "18:00", live: { note20: 18, exos: [{ key: "triceps_corde", w: w[w.length - 1], n: 4, status: "done", sets: w.map((v) => ({ reps: 12, feel: "dur", w: v })) }] } });
  assert.equal(run("(function(){DB.logs=[];return cordeReset1217()||null;})()"), null);
  const logs = [L("1", "2026-08-10", [22, 24]), L("2", "2026-09-18", [18, 20]), L("3", "2026-12-07", [18, 18, 18, 18]), L("1797536565064", "2026-12-17", [18, 18])];
  const r = run("(function(){DB.logs=__l;DB.weights.triceps_corde=[{date:'2026-04-04',val:16},{date:'2026-10-01',val:20},{date:'2026-11-16',val:18}];DB.recHidden={triceps_corde:{'1':{h:1,at:5}}};DB.deletedWeights={};"
    + "var n=cordeReset1217(), again=cordeReset1217()||null;return {n:n,again:again,hist:exoHistory('triceps_corde').rows.map(function(x){return x.id;}),top:recTop('triceps_corde').map(function(x){return x.id;}),"
    + "w:DB.weights.triceps_corde,del:DB.deletedWeights.triceps_corde,cur:getCurrentWeight('triceps_corde'),logs:DB.logs.length,note:DB.logs[3].live.note20,nx:nxHistory('triceps_corde',4,'2026-12-31').length};})()", { __l: logs });
  assert.equal(r.n, 3); assert.equal(r.again, null);
  assert.deepEqual(r.hist, ["3"]); assert.deepEqual(r.top, ["3"]);
  assert.deepEqual(r.w.map((a) => a.val), [16, 18, 16]); assert.deepEqual(r.del, ["2026-10-01"]);
  assert.equal(r.cur, 16); assert.equal(r.logs, 4); assert.equal(r.note, 18); assert.equal(r.nx, 1);
});
