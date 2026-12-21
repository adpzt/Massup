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

test("jour de shaker = lait ET collagène, dès que les deux sont activés (lait : 21/12)", () => {
  run("DB.profile.suppl={lait:'2026-12-20',colla:'2026-12-14'}; DB.nutrition={}; nutWeekFill('lait','2027-01-04',5); nutWeekFill('colla','2027-01-04',6)");
  assert.equal(run("shakerWeekDays('2027-01-04')"), 5);
  run("DB.nutrition={}; nutWeekFill('lait','2026-12-21',5); nutWeekFill('colla','2026-12-21',6)");
  assert.equal(run("shakerWeekDays('2026-12-21')"), 5, "dès le 21/12 (lait activé par Adrien)");
  run("DB.nutrition={}; nutWeekFill('lait','2026-12-14',5); nutWeekFill('colla','2026-12-14',6)");
  assert.equal(run("shakerWeekDays('2026-12-14')"), 0, "avant le 21/12, hors note : rien ne change");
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

// Consignes sur n jours depuis le 17/12 : skip(i) = jour raté, peel(i) = peau signalée ; renvoie l'état de chaque jour
function play(n, opt = {}) {
  run("DB.nutrition={}; DB.profile.suppl={gels:'2026-12-17',gelsD:1}");
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = run(`rankAddDays('2026-12-17',${i})`);
    if (opt.peel && opt.peel(i)) run(`ensureNutriDay('${d}').skinP=true`);
    out.push(Object.assign({ d }, JSON.parse(run(`JSON.stringify(gelsState('${d}'))`))));
    if (!(opt.skip && opt.skip(i))) run(`ensureNutriDay('${d}').skinS=true; ensureNutriDay('${d}').skinM=true`);
  }
  return out;
}

test("gels : rien avant « Je l'ai », même avec l'ancien Curaspot", () => {
  run("DB.nutrition={}; DB.profile.suppl={cura:'2026-12-16',curaB:0}");
  assert.equal(run("gelsState('2026-12-17')"), null);
});

test("gels, tout coché : dates de chaque palier, jamais Cutacnyl au-delà de 90 jours", () => {
  const L = play(400), first = (s) => L.find((x) => x.stage === s).d;
  assert.deepEqual(L.slice(0, 4).map((x) => x.soir), [true, false, true, false], "un soir sur deux");
  assert.equal(L[0].left, 7);
  assert.equal(first(2), "2026-12-30");
  assert.equal(first(3), "2027-01-13");
  assert.equal(first(4), "2027-01-26");
  assert.equal(first(5), "2027-03-09");
  assert.equal(first(6), "2027-04-13");
  assert.deepEqual(L.slice(27, 31).map((x) => x.matin), [true, false, true, false], "un matin sur deux");
  assert.ok(L.every((x) => x.stage < 2 || x.soir), "Différine chaque soir dès le palier 2");
  assert.ok(L.every((x) => !x.matin || (x.stage >= 3 && x.stage <= 5)));
  const c5 = L.filter((x) => x.stage === 5 && x.matin).length / (L.filter((x) => x.stage === 5).length / 7);
  assert.ok(c5 >= 2 && c5 <= 3, "palier 5 : 2 à 3 fois par semaine");
  assert.equal(L[399].stage, 6);
});

test("gels : un soir raté vaut un repos, la Différine revient le lendemain et le palier attend", () => {
  let L = play(4, { skip: (i) => i === 1 });
  assert.deepEqual(L.map((x) => x.soir), [true, false, true, false], "repos raté : rien ne change");
  L = play(4, { skip: (i) => i === 0 });
  assert.deepEqual(L.map((x) => x.soir), [true, true, false, true], "Différine ratée : elle revient le lendemain");
  assert.equal(L[1].left, 7);
  L = play(60, { skip: (i) => i % 4 === 0 });
  assert.ok(L.find((x) => x.stage === 2).d > "2026-12-30", "étape plus longue");
  assert.ok(L.some((x) => x.stage === 3), "mais elle avance quand même");
});

test("gels : 14 jours d'arrêt = un palier en arrière ; peau qui pèle = 3 jours de pause puis un palier en arrière", () => {
  let L = play(40, { skip: (i) => i >= 20 && i < 33 });
  assert.equal(L[33].stage, 2, "13 jours sans rien : même palier");
  L = play(40, { skip: (i) => i >= 20 && i < 34 });
  assert.equal(L[19].stage, 2);
  assert.equal(L[34].stage, 1);
  L = play(60, { peel: (i) => i === 45 });
  assert.equal(L[44].stage, 4);
  assert.deepEqual(L.slice(45, 49).map((x) => [x.stage, x.soir, x.matin]), [[3, false, false], [3, false, false], [3, false, false], [3, true, true]]);
  L = play(60, { peel: (i) => i === 45 || i === 46 });
  assert.equal(L[46].stage, 3, "signalé deux jours de suite : un seul palier");
});

test("skincare : vraies dates, jour oublié proposé, jour avec seulement « peau qui pèle » gardé", () => {
  run("todayStr=function(){return '2026-12-18';}; creaNowDay=function(){return '2026-12-18';}; DB.nutrition={}");
  assert.equal(run("skinFreeDay('skinS')"), "2026-12-18");
  run("skinSet('skinS','2026-12-18',true)");
  assert.equal(run("skinFreeDay('skinS')"), "2026-12-17");
  assert.equal(run("skinLastDay('skinS')"), "2026-12-18");
  assert.equal(run("nutWeekCount('skinS','2026-12-14')"), 1);
  run("skinSet('skinS','2026-12-18',false); skinSet('skinP','2026-12-18',true)");
  assert.equal(run("DB.nutrition['2026-12-18'].skinP"), true);
});

test("coches de la semaine du 14/12 remises à leur vraie date, une seule fois", () => {
  run("todayStr=function(){return '2026-12-18';}; DB.nutrition={}; DB.profile.suppl={gels:'2026-12-17',gelsS:1,gelsM:2}; nutWeekFill('skinS','2026-12-14',2); nutWeekFill('skinM','2026-12-14',3)");
  assert.equal(run("skinDates1217()"), true);
  assert.equal(run("['14','15','16','17','18'].map(function(x){var e=DB.nutrition['2026-12-'+x]||{};return (e.skinS?'S':'-')+(e.skinM?'M':'-');}).join(' ')"), "SM -M -- SM --");
  assert.equal(run("gelsState('2026-12-18').soir"), false, "Différine mise le 17 → repos le 18");
  assert.equal(run("skinDates1217()"), undefined);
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

test("mémo du jour : compte ce qui est touché aujourd'hui (jusqu'à 5 h), retrait compris, sans toucher aux compteurs ; fusion la plus récente", () => {
  const ctn = run("creaNowDay.toString()");
  run("DB.nutrition={}; DB.objDay={}; DB.logs=[]; DB.profile.suppl={}; todayStr=function(){return '2026-12-17';}; creaNowDay=function(){return '2026-12-17';}; nutWeekFill('zinc','2026-12-14',2)");
  assert.equal(run("objDayN('zinc')"), 0, "noté les jours d'avant : pas coloré");
  run("nutTapWeek('zinc')");
  assert.equal(run("objDayN('zinc')"), 1); assert.equal(run("nutWeekCount('zinc','2026-12-14')"), 3);
  run("nutTapWeek('maison'); nutTapWeek('maison'); nutTapWeek('maison')");
  assert.equal(run("objDayN('maison')"), 3);
  run("nutUntapWeek('maison')"); assert.equal(run("objDayN('maison')"), 2);
  run("DB.nutrition['2026-12-17']=Object.assign(DB.nutrition['2026-12-17']||{},{crea:10,skinS:true})");
  assert.equal(run("objDayN('crea')"), 2); assert.equal(run("objDayN('skinS')"), 1); assert.equal(run("objDayN('skinM')"), 0);
  run("DB.objDay['2026-11-01']={zinc:{n:1,at:1}}; nutUntapWeek('zinc')");
  assert.equal(run("objDayN('zinc')"), 0); assert.equal(run("DB.objDay['2026-11-01']===undefined"), true, "vieux jours retirés");
  run("creaNowDay=function(){return '2026-12-18';}"); assert.equal(run("objDayN('maison')"), 0, "nouveau jour : remis à zéro");
  run("DB.objDay={'2026-12-17':{kiwi:{n:1,at:100},zinc:{n:2,at:300}}}; mergeBackupIntoDB({objDay:{'2026-12-17':{kiwi:{n:2,at:200},zinc:{n:1,at:200}}}})");
  assert.equal(run("DB.objDay['2026-12-17'].kiwi.n"), 2); assert.equal(run("DB.objDay['2026-12-17'].zinc.n"), 2);
  run("creaNowDay=" + ctn);
});

test("jour par jour (20/12) : corriger un jour précis, retrait sur le jour noté le plus récent, skincare à sa date", () => {
  const ctn = run("creaNowDay.toString()"), tsn = run("todayStr.toString()");
  run("DB.nutrition={}; DB.objDay={}; DB.logs=[]; todayStr=function(){return '2026-12-20';}; creaNowDay=function(){return '2026-12-20';}");
  run("objDayStep('dents','2026-12-18',1); objDayStep('dents','2026-12-18',1); objDayStep('dents','2026-12-19',1)");
  assert.equal(run("objDayAt('dents','2026-12-18')"), 2); assert.equal(run("objDayAt('dents','2026-12-19')"), 1);
  assert.equal(run("nutWeekCount('dents','2026-12-14')"), 3);
  assert.equal(run("objDayStep('dents','2026-12-18',1)"), false, "2 par jour au plus");
  assert.equal(run("objDayStep('zinc','2026-12-17',-1)"), false, "rien à retirer ce jour-là");
  assert.equal(run("objDayStep('zinc','2026-12-13',1)"), false, "semaine passée : non");
  run("nutUntapWeek('dents')"); // le chiffre touché : retire du 19 (aujourd'hui n'a rien)
  assert.equal(run("objDayAt('dents','2026-12-19')"), 0); assert.equal(run("nutWeekCount('dents','2026-12-14')"), 2);
  run("objDayStep('skinS','2026-12-16',1)");
  assert.equal(run("skinOn('skinS','2026-12-16')"), true); assert.equal(run("objDayAt('skinS','2026-12-16')"), 1);
  run("objDayStep('skinS','2026-12-16',-1)"); assert.equal(run("skinOn('skinS','2026-12-16')"), false);
  run("creaNowDay=" + ctn + "; todayStr=" + tsn);
});

test("note v7 (dès le 21/12) : soin, plats maison, compléments, nuits à 5/7, pas hors note", () => {
  const tsn = run("todayStr.toString()"), ctn = run("creaNowDay.toString()");
  run("todayStr=function(){return '2026-12-30';}; creaNowDay=function(){return '2026-12-30';}; DB.nutrition={}; DB.objDay={}; DB.logs=[]; DB.sleepLog={}; DB.profile.suppl={}; DB.noteGrav={}");
  const B = (ws) => run("JSON.stringify(bilanNoteWeekV5('" + ws + "'))");
  let b = JSON.parse(B("2026-12-21"));
  assert.equal(b.b, 7); assert.equal(b.pil.some((P) => P.k === "soin"), true);
  assert.equal(JSON.stringify(b.pil).includes("Pas"), false, "pas hors note");
  const crit = (b, n) => { for (const P of b.pil) for (const c of P.c) if (c[0] === n) return c[2]; return null; };
  assert.equal(crit(b, "Brossage"), 0);
  // 1 brossage par jour, 3 jours à 2 → 10 : plein
  run("for(var i=0;i<7;i++){ var d=rankAddDays('2026-12-21',i); DB.objDay[d]={dents:{n:i<3?2:1,at:1}}; } nutWeekFill('dents','2026-12-21',10)");
  assert.equal(crit(JSON.parse(B("2026-12-21")), "Brossage"), 1);
  run("DB.objDay['2026-12-24'].dents.n=0"); // un jour sans, toujours 10 au total → 0,5
  assert.equal(crit(JSON.parse(B("2026-12-21")), "Brossage"), 0.5);
  // compléments : D3 et zinc actifs, 5/7 chacun = plein ; skincare 5 + 5 = plein ; plats 10 = plein
  run("nutWeekFill('vitd','2026-12-21',5); nutWeekFill('zinc','2026-12-21',5); nutWeekFill('maison','2026-12-21',10); for(var i=0;i<5;i++){ var e=ensureNutriDay(rankAddDays('2026-12-21',i)); e.skinM=e.skinS=true; }");
  b = JSON.parse(B("2026-12-21"));
  assert.equal(crit(b, "Compléments"), 1); assert.equal(crit(b, "Skincare"), 1); assert.equal(crit(b, "Plats maison"), 1);
  assert.equal(b.malus.some((m) => /pas$/.test(m.l)), false);
  // 20/12 (soir) : v7 dès la semaine du 14/12 ; celle du 07/12 garde l'ancien barème
  assert.equal(JSON.parse(B("2026-12-14")).b, 7);
  assert.equal(JSON.parse(B("2026-12-07")).b, undefined);
  // skincare au prorata des jours depuis les gels (reçus le 17/12) : 4 soirs + 3 matins = plein ; brossage : jours d'avant le 17/12 ignorés
  run("DB.profile.suppl={gels:'2026-12-17'}; ['2026-12-17','2026-12-18','2026-12-19','2026-12-20'].forEach(function(d,i){ var e=ensureNutriDay(d); e.skinS=true; if(i) e.skinM=true; DB.objDay[d]={dents:{n:2,at:1}}; }); nutWeekFill('dents','2026-12-14',10)");
  b = JSON.parse(B("2026-12-14"));
  assert.equal(crit(b, "Skincare"), 1); assert.equal(crit(b, "Brossage"), 1);
  assert.equal(run("skinPossible('2026-12-14','skinS')+'/'+skinPossible('2026-12-14','skinM')+'/'+skinPossible('2026-12-21','skinM')"), "4/3/7");
  run("todayStr=" + tsn + "; creaNowDay=" + ctn);
});

test("objectifs : vert seulement au maximum (dents 14, plats maison 12, le reste au total)", () => {
  assert.equal(run("objFullAt('dents',14)+'/'+objFullAt('maison',10)+'/'+objFullAt('zinc',7)+'/'+objFullAt('taie',1)"), "14/12/7/1");
  assert.equal(run("supplOkAt('zinc',7)"), 5, "la note reste pleine à 5/7");
});

test("21/12 : une séance préparée lancée ne revient plus par la fusion d'une ancienne copie (pierre tombale preparedOff)", () => {
  const P = "{sel:{sid:'s1'},sname:'PUSH',title:'PUSH sur mesure',count:8,date:'2026-12-19'}";
  run("DB.prepared=null; DB.preparedOff=1797800000000; mergeBackupIntoDB({prepared:" + P + "})");
  assert.equal(run("DB.prepared"), null, "copie sans date de création : pas ressuscitée");
  run("DB.prepared=null; DB.preparedOff=1797800000000; mergeBackupIntoDB({prepared:{sel:{sid:'s2'},sname:'PULL',count:6,date:'2026-12-22',at:1797900000000}})");
  assert.equal(run("DB.prepared&&DB.prepared.sname"), "PULL", "une séance préparée APRÈS est bien reprise");
  run("DB.prepared=" + P + "; DB.preparedOff=0; mergeBackupIntoDB({preparedOff:1797800000000})");
  assert.equal(run("DB.prepared"), null, "lancée sur un autre appareil : retirée ici aussi");
  assert.equal(run("DB.preparedOff"), 1797800000000);
});
