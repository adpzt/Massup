"use strict";
// Mode DUO du LiveUp (29/11/2026) : deux exos alternent une série chacun ; 30 s après A, repos complet après B ;
// quand l'un a fini, l'autre continue seul ; chaque exo garde ses propres séries.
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
  vm.runInContext("asRender=function(){};asSave=function(){};showToast=function(){};asSound=function(){};updateWorkoutPushTimer=function(){};asFinishWorkout=function(){ AS.finished=true; };", ctx);
  return (c) => vm.runInContext(c, ctx);
}
const SET = "(function(){ asSetDone(); var r=Math.round((AS.restEnd-Date.now())/1000); asPendFeel('dur'); asValidateSet(); return r; })()";

test("duo : A ↔ B en alternance, 30 s après A, repos complet après B, puis l'autre continue seul", () => {
  const run = load();
  run(`(function(){ var a=asMakeExo('tirage_vert'), b=asMakeExo('pecdeck'), c=asMakeExo('face_pull'); a.n=2; b.n=3; c.n=1;
    AS={step:'exo',exos:[a,c,b],cur:0,setIdx:1,phase:'work',introIdx:0,restEnd:null,sname:'PULL',sid:'s2',stype:'pull',sel:{}}; asDuoLink(0,2); })()`);
  assert.deepEqual(JSON.parse(run("JSON.stringify(AS.exos.map(function(x){return x.key;}))")), ["tirage_vert", "pecdeck", "face_pull"], "B se place juste après A");
  assert.equal(run(SET), 30, "après A : 30 s pour changer de poste");
  assert.deepEqual(JSON.parse(run("JSON.stringify([AS.exos[AS.cur].key,AS.phase])")), ["pecdeck", "intro"], "1er passage sur B : son intro");
  run("AS.phase='work'");
  const rB = run(SET);
  assert.equal(rB, Math.max(run("AS.exos[0].rest"), run("AS.exos[1].rest")), "après B : le repos le plus long des deux");
  assert.equal(run("AS.exos[AS.cur].key"), "tirage_vert");
  run("AS.phase='work'"); run(SET); // A : 2e et dernière série → A terminé, on va sur B
  assert.deepEqual(JSON.parse(run("JSON.stringify([AS.exos[0].status,AS.exos[AS.cur].key])")), ["done", "pecdeck"]);
  run("AS.phase='work'"); run(SET); // B série 2 : A fini → B continue seul
  assert.equal(run("AS.exos[AS.cur].key"), "pecdeck", "plus d'alternance une fois A terminé");
  assert.deepEqual(JSON.parse(run("JSON.stringify(AS.exos.map(function(x){return x.sets.length;}))")), [2, 2, 0], "chaque exo garde ses propres séries");
  run("asDuoUnlink(0)");
  assert.equal(run("asDuoPartner(AS.exos[1])"), -1, "duo défait");
});

// 13/12 (Adrien) : le repos de A court pendant B → après B, seulement ce qu'il reste (30 s minimum).
test("duo : après B, le repos déduit le temps écoulé depuis la fin de A", () => {
  const run = load();
  run(`(function(){ var a=asMakeExo('tirage_vert'), b=asMakeExo('pecdeck'); a.n=3; b.n=3; a.rest=150; b.rest=90;
    AS={step:'exo',exos:[a,b],cur:0,setIdx:1,phase:'work',introIdx:0,restEnd:null,sname:'PULL',sid:'s2',stype:'pull',sel:{}}; asDuoLink(0,1); })()`);
  assert.equal(run(SET), 30, "après A : 30 s");
  run("AS.phase='work'; AS.duoT.t-=75000"); // B fini 1:15 après la fin de A
  assert.equal(run(SET), 75, "2:30 − 1:15 = 1:15 de repos");
  run("AS.phase='work'"); run(SET); // A série 2
  run("AS.phase='work'; AS.duoT.t-=200000"); // B très long
  assert.equal(run(SET), 30, "jamais moins de 30 s");
});
