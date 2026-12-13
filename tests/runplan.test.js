"use strict";
// Programme course sur tapis (13/12/2026) : 16 séances, séance suivante déduite du ressenti des blocs de course.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

function load() {
  const ctx = { console, JSON, Math, DB: { logs: [] }, getProfileBodyWeight: () => 75 };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("cardio.js", "utf8"), ctx, { filename: "cardio.js" });
  return (code) => vm.runInContext(code, ctx);
}
const log = (date, n, fbs) => ({ date, time: "08:00", live: { exos: [{ key: "cardio_liss", sets: [{ reps: 20 }],
  cardio: { type: "course", plan: { n }, segs: [{ k: "w", min: 5 }].concat(fbs.map((f) => ({ k: "r", min: 6, kmh: 7.5, inc: 1, fb: f }))) } }] } });

test("16 séances, échauffement et fin en marche, course à 1 %", () => {
  const run = load();
  assert.equal(run("RUN_PLAN.length"), 16);
  assert.equal(run("RUN_PLAN.every(function(p){ return p.b[0].k==='w'&&p.b[p.b.length-1].k==='c'&&p.b.filter(function(b){ return b.k==='r'; }).every(function(b){ return b.inc===1; }); })"), true);
  assert.equal(run("runPlanState().n"), 1, "sans séance : la 1re");
});

test("progression : correct → suivante ; tout facile → on en saute une ; pas tenu → on refait, 2 fois → on recule", () => {
  const run = load();
  const set = (logs) => run("DB.logs=" + JSON.stringify(logs) + ",1");
  set([log("2026-12-13", 1, ["ok", "dur"])]);
  assert.equal(run("runPlanState().n"), 2);
  set([log("2026-12-13", 1, ["facile", "facile"])]);
  assert.equal(run("runPlanState().n"), 3);
  set([log("2026-12-13", 3, ["ok", "echec"])]);
  assert.equal(run("runPlanState().n"), 3, "pas tenu : on refait la même");
  set([log("2026-12-13", 3, ["ok", "echec"]), log("2026-12-15", 3, ["echec", "dur"])]);
  assert.equal(run("runPlanState().n"), 2, "2 échecs de suite : on recule d'une");
  set([log("2026-12-13", 16, ["ok"])]);
  assert.equal(run("runPlanState().n"), 16, "au bout : on garde la dernière");
});

test("ressenti global = le pire bloc de course ; manque un bloc → rien", () => {
  const run = load();
  assert.equal(run("runPlanFeel({segs:[{k:'w'},{k:'r',fb:'facile'},{k:'r',fb:'echec'}]})"), "dur");
  assert.equal(run("runPlanFeel({segs:[{k:'r',fb:'facile'},{k:'r',fb:'ok'}]})"), "ok");
  assert.equal(run("runPlanFeel({segs:[{k:'r',fb:'facile'},{k:'r'}]})"), null);
});

test("13/12 (soir) : chaque séance du programme dure exactement 25 min, la course ne dépasse jamais 18 min", () => {
  const run = load();
  assert.equal(run("RUN_PLAN.every(function(p){ return p.b.reduce(function(a,b){ return a+b.min; },0)===25; })"), true);
  assert.equal(run("RUN_PLAN.every(function(p){ return p.b.filter(function(b){ return b.k==='r'; }).reduce(function(a,b){ return a+b.min; },0)<=18; })"), true);
  assert.equal(run("RUN_PLAN[0].b.map(function(b){ return b.k+b.min; }).join(' ')"), "w3 r6 w2 r6 c8");
});
