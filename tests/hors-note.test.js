"use strict";
// 26/12/2026 (Adrien) : semaines des fêtes (21/12 et 28/12) hors note.
const assert = require("node:assert/strict"), fs = require("node:fs"), test = require("node:test"), vm = require("node:vm");
function stub() { return new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : stub()), apply: () => stub(), construct: () => stub() }); }
const ctx = { console, Date, JSON, Math, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: stub(), navigator: { userAgent: "" }, location: { search: "", hash: "" },
  fetch: () => Promise.resolve(stub()), matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {}, removeEventListener() {}, initAuth() {} };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ["saison.js", "cardio.js"]) vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
require("./_app").loadApp(vm, ctx);
const run = (c) => vm.runInContext(c, ctx);
run("saveDB=function(){}; todayStr=function(){return '2027-01-05';}; noteWeekClosed=function(){return true;}; wrDataReady=function(){return true;}; _cloudPullOk=true; DB.rank.weekly={'2026-12-21':{v:3},'2026-12-28':{v:3}}; DB.noteGrav={}");

test("21/12 et 28/12 : note null, sans malus, jamais gravées ; 04/01 notée", () => {
  for (const w of ["2026-12-21", "2026-12-28"]) {
    assert.equal(run(`bilanNoteWeek('${w}').note`), null);
    assert.equal(run(`bilanNoteWeek('${w}').malus.length`), 0);
    assert.equal(run(`DB.noteGrav['${w}']===undefined`), true);
  }
  assert.equal(run("typeof bilanNoteWeek('2027-01-04').note"), "number");
  assert.equal(run("typeof bilanNoteWeek('2026-12-14').note"), "number");
});
test("une gravure venue d'une version pas à jour est ignorée", () => {
  run("DB.noteGrav['2026-12-21']={v:5,gelv:2,note:9,at:1}");
  assert.equal(run("bilanNoteWeek('2026-12-21').note"), null);
});
test("moyenne de décembre = semaines du 07 et du 14 seulement", () => {
  run("DB.noteGrav={'2026-12-07':{v:5,gelv:2,note:15,salle:3},'2026-12-14':{v:5,gelv:2,note:17,salle:4}}");
  assert.equal(run("bilanNoteMonth('2026-12').note"), 16);
  assert.equal(run("bilanNoteMonth('2026-12').weeks"), 2);
});

test("PUSH complet du 26/12 : proposé une fois, jamais remis après lancement, retiré le lendemain", () => {
  run("todayStr=function(){return '2026-12-26';}; DB.logs=[{id:1,date:'2026-12-22',sessions:['s1']}]; DB.prepared=null; DB.preparedOff=0; pushComplet1226()");
  assert.equal(run("DB.prepared.title"), "PUSH complet");
  assert.equal(run("Object.keys(DB.prepared.cfg).every(function(k){return DB.prepared.order.indexOf(k)>=0;})"), true);
  run("DB.prepared=null; DB.preparedOff=PUSH1226_AT+1; pushComplet1226()");
  assert.equal(run("DB.prepared"), null);
  run("DB.preparedOff=0; pushComplet1226(); todayStr=function(){return '2026-12-27';}; pushComplet1226()");
  assert.equal(run("DB.prepared"), null);
});
