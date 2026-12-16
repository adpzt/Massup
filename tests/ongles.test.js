"use strict";
// 16/12/2026 (demande d'Adrien) : encadré « Ongles » — réponse du jour, semaines, fusion entre appareils, rappel de 22 h.
const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const fs = require("node:fs");
const { scheduledReminders, needsHistory } = require("../api/push-dispatch")._test;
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
const json = (c) => JSON.parse(run("JSON.stringify(" + c + ")"));
run("saveDB=function(){}; creaNowDay=function(){return '2026-12-23';}; DB.ongles={};");

test("Non = 0 doigt sans intensité ; Oui = 1 à 10 doigts + intensité ; effacer = plus de réponse", () => {
  run("ongSet('2026-12-21',0,2); ongSet('2026-12-22',14,3)");
  assert.equal(run("ongGet('2026-12-21').n"), 0);
  assert.equal(run("ongGet('2026-12-21').i"), undefined);
  assert.equal(run("ongGet('2026-12-22').n"), 10);
  run("ongSet('2026-12-22',null)");
  assert.equal(run("ongGet('2026-12-22')"), null);
  assert.equal(run("DB.ongles['2026-12-22'].del"), 1);
});

test("ni jour futur, ni jour d'avant le départ", () => {
  assert.equal(run("ongSet('2026-12-24',0)"), false);
  assert.equal(run("ongSet('2026-12-15',0)"), false);
});

test("semaine : un soir sans réponse n'est ni un « sans » ni un écart", () => {
  run("DB.ongles={}; ongSet('2026-12-16',3,2); ongSet('2026-12-17',0); ongSet('2026-12-19',4,1); ongSet('2026-12-21',0)");
  assert.deepEqual(json("ongWeek('2026-12-14')"), { ws: "2026-12-14", rep: 3, sans: 1, doigts: 7 });
  assert.deepEqual(json("ongWeeks(8).map(function(w){return w.ws;})"), ["2026-12-21", "2026-12-14"]);
});

test("rechargement puis fusion : la réponse la plus récente gagne, un effacement ne ressuscite pas", () => {
  store.massup_db = JSON.stringify({ ongles: { "2026-12-18": { n: 2, i: 1, at: 50 } } });
  run("DB.ongles={}; loadDB()");
  assert.equal(run("ongGet('2026-12-18').n"), 2);
  run("DB.ongles={'2026-12-17':{n:3,at:100},'2026-12-18':{del:1,at:300}}; mergeBackupIntoDB({ongles:{'2026-12-17':{n:0,at:200},'2026-12-18':{n:5,at:250},'2026-12-19':{n:1,at:10}}})");
  assert.equal(run("ongGet('2026-12-17').n"), 0);
  assert.equal(run("ongGet('2026-12-18')"), null);
  assert.equal(run("ongGet('2026-12-19').n"), 1);
  run("mergeBackupIntoDB({ongles:{'2026-12-17':{n:9,at:150}}})");
  assert.equal(run("ongGet('2026-12-17').n"), 0, "plus ancien : ignoré");
});

test("rappel de 22 h : seulement sans réponse, jamais chez Melati, jamais un jour gelé", () => {
  const clock = { date: "2026-12-17", dow: 4, minute: 22 * 60 };
  const rem = { enabled: true, hydrationEnabled: false, workoutEnabled: false, sleepLogEnabled: false, bedtimeEnabled: false, nailEnabled: true, nailTime: "22:00" };
  const n = (over, c) => scheduledReminders({ reminders: rem, ongles: {}, ...over }, c || clock).length;
  assert.equal(n({}), 1);
  assert.equal(n({ ongles: null }), 1);
  assert.equal(n({ ongles: { "2026-12-16": { n: 0, at: 1 } } }), 1);
  assert.equal(n({ ongles: { "2026-12-17": { n: 0, at: 1 } } }), 0, "« Non » est une réponse");
  assert.equal(n({ ongles: { "2026-12-17": { n: 3, at: 1 } } }), 0);
  assert.equal(n({ ongles: { "2026-12-17": { del: 1, at: 1 } } }), 1);
  assert.equal(n({ ongles: undefined }), 0, "lecture incomplète : on se tait");
  assert.equal(n({}, { ...clock, minute: 21 * 60 + 59 }), 0);
  assert.equal(n({ rank: { pauses: [{ start: "2026-12-17", end: "2026-12-17" }] } }), 0);
  const melati = { ...rem }; delete melati.nailEnabled; delete melati.nailTime;
  assert.equal(n({ reminders: melati }), 0);
  assert.equal(needsHistory({ reminders: rem }, clock), true);
  assert.equal(needsHistory({ reminders: melati }, clock), false);
});
