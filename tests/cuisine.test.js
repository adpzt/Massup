"use strict";
// Plats de la semaine (29/11/2026, cuisine.js) : validation du JSON du coach, import qui n'écrase jamais
// une semaine sur erreur, réimport = remplacement sans doublon, fusion cloud (le plus récent gagne), cibles par date.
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
vm.runInContext(fs.readFileSync("cuisine.js", "utf8"), ctx, { filename: "cuisine.js" });
const run = (code, vars) => { Object.assign(ctx, vars || {}); return vm.runInContext(code, ctx); };
run("saveDB=function(){}; showToast=function(){};");

function week(over) {
  return Object.assign({
    format: "massup-plats-semaine", version: 1, semaine_du: "2026-11-29", genere_le: "2026-11-29",
    cibles: { kcal: 3000, glucides: 400, proteines: 160, lipides: 75 },
    creneaux_dehors: [{ creneau: "Mar 1er soir", note: "Concert" }],
    plats: [{
      id: "2026-11-29-riz", date_cuisine: "2026-11-29", creneaux: ["Dim 29 soir", "Lun 30 midi"], titre: "Riz sauté poulet",
      portions: 2, temps_min: 25, macros_portion: { kcal: 1310, glucides: 186, proteines: 78, lipides: 23 },
      ingredients: [{ nom: "Riz thaï sec", quantite: "400 g" }],
      sauce: { nom: "Sauce gochujang", ingredients: [{ nom: "Gochujang", quantite: "2 càs" }] },
      etapes: [{ texte: "Riz au rice cooker.", plaque: null, minutes: null }, { texte: "Poulet.", plaque: 8, minutes: 10 }],
      notes: ["Œufs bien cuits."], tags: ["riz"],
    }],
    reste_frigo: ["8 œufs"],
  }, over || {});
}
const J = (o) => JSON.stringify(o);

test("un JSON valide passe, avec un résumé lisible", () => {
  run("DB.nutriA={day:{},favs:[]}");
  const v = run(`CUISINE.validate(${J(J(week()))})`);
  assert.equal(v.ok, true);
  assert.match(v.resume, /^1 plat, du dim 29 au dim 29$/);
  assert.equal(v.replace, false);
});

test("le bloc copié avec ses ``` de Markdown est accepté", () => {
  const v = run(`CUISINE.validate(${J("```json\n" + J(week()) + "\n```")})`);
  assert.equal(v.ok, true);
});

test("erreurs : format, plaque hors 1-9, macros manquantes, id en double, JSON cassé", () => {
  assert.equal(run(`CUISINE.validate(${J(J(week({ format: "autre" })))})`).ok, false);
  const w1 = week(); w1.plats[0].etapes[1].plaque = 12;
  assert.match(run(`CUISINE.validate(${J(J(w1))})`).err, /plaque/);
  const w2 = week(); delete w2.plats[0].macros_portion.lipides;
  assert.match(run(`CUISINE.validate(${J(J(w2))})`).err, /macros_portion/);
  const w3 = week(); w3.plats.push(JSON.parse(J(w3.plats[0])));
  assert.match(run(`CUISINE.validate(${J(J(w3))})`).err, /double/);
  assert.equal(run(`CUISINE.validate("{ pas du json")`).ok, false);
  const w4 = week(); w4.plats[0].sauce = null;
  assert.equal(run(`CUISINE.validate(${J(J(w4))})`).ok, true, "sauce null autorisée");
});

test("un import invalide ne touche pas la semaine enregistrée ; réimporter remplace sans doublon", () => {
  run("DB.nutriA={day:{},favs:[]}");
  run(`CUISINE.saveWeek(${J(week())})`);
  const bad = week(); bad.plats = [];
  assert.equal(run(`CUISINE.validate(${J(J(bad))})`).ok, false);
  assert.equal(run("DB.nutriA.pw.weeks['2026-11-29'].data.plats.length"), 1);
  const w = week(); w.plats[0].titre = "Riz sauté poulet v2";
  assert.equal(run(`CUISINE.validate(${J(J(w))})`).replace, true);
  run(`CUISINE.saveWeek(${J(w)})`);
  assert.equal(run("Object.keys(DB.nutriA.pw.weeks).length"), 1);
  assert.equal(run("DB.nutriA.pw.weeks['2026-11-29'].data.plats[0].titre"), "Riz sauté poulet v2");
});

test("fusion cloud : la version la plus récente gagne, une semaine absente arrive, un retrait (off) ne revient pas", () => {
  run("DB.nutriA={day:{},favs:[],pw:{weeks:{'2026-11-29':{data:{plats:[{titre:'local'}]},at:200}},keep:{a:{plat:{id:'a'},at:300,off:true}}}}");
  run(`mergeBackupIntoDB({nutriA:{pw:{weeks:{'2026-11-29':{data:{plats:[{titre:'vieux'}]},at:100},'2026-12-06':{data:{plats:[]},at:50}},keep:{a:{plat:{id:'a'},at:250}}}}})`);
  assert.equal(run("DB.nutriA.pw.weeks['2026-11-29'].data.plats[0].titre"), "local");
  assert.equal(run("!!DB.nutriA.pw.weeks['2026-12-06']"), true);
  assert.equal(run("DB.nutriA.pw.keep.a.off"), true);
  run(`mergeBackupIntoDB({nutriA:{pw:{weeks:{'2026-11-29':{data:{plats:[{titre:'neuf'}]},at:900}}}}})`);
  assert.equal(run("DB.nutriA.pw.weeks['2026-11-29'].data.plats[0].titre"), "neuf");
});

test("cibles par date : lipides 85 → 75 le 01/12, sèche le 04/01/2027", () => {
  assert.equal(run("CUISINE.ciblesDate('2026-11-30').lipides"), 85);
  assert.equal(run("CUISINE.ciblesDate('2026-12-01').lipides"), 75);
  assert.equal(run("CUISINE.ciblesDate('2026-12-01').platLMax"), 30);
  assert.equal(run("CUISINE.ciblesDate('2026-12-01').glucides"), 400);
  // 17/12 : stabilisation (paliers de saison.js)
  assert.deepEqual(JSON.parse(run("JSON.stringify(['2026-12-16','2026-12-17','2026-12-21','2026-12-28'].map(function(d){var c=CUISINE.ciblesDate(d);return [c.kcal,c.glucides,c.lipides,c.platKMin,c.platLMax];}))")),
    [[3000, 400, 75, 1150, 30], [2800, 360, 75, 1000, 25], [2700, 360, 70, 1000, 25], [2700, 360, 65, 1000, 25]]);
  assert.equal(run("CUISINE.ciblesDate('2027-01-04').kcal"), 2300); // 13/12
  assert.equal(run("CUISINE.ciblesDate('2027-01-04').platLMax"), 25);
});
