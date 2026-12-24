"use strict";
// 24/12/2026 (Adrien, à 0 h 45 : « on est encore mercredi ») : la journée des objectifs finit à 5 h, et leur semaine aussi.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");
function stub() {
  return new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => "" : k === "length" ? 0 : stub()), apply: () => stub(), construct: () => stub() });
}
let now = 0;
class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
const at = (s) => { now = new Date(s).getTime(); };
at("2026-12-24T00:45:00");
const ctx = {
  console, Date: FakeDate, JSON, Math, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: stub(), navigator: { userAgent: "" }, location: { search: "", hash: "" },
  fetch: () => Promise.resolve(stub()), matchMedia: () => ({ matches: false, addEventListener() {} }),
  addEventListener() {}, removeEventListener() {}, initAuth() {},
};
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ["saison.js", "cardio.js"]) vm.runInContext(fs.readFileSync(f, "utf8"), ctx, { filename: f });
require("./_app").loadApp(vm, ctx);
const run = (c) => vm.runInContext(c, ctx);
const reset = () => run("saveDB=function(){}; showToast=function(){}; renderBilanWeekNut=function(){}; DB.nutrition={}; DB.objDay={}; DB.logs=[]; DB.profile={suppl:{lait:'2026-12-14',colla:'2026-12-14'}};");
const KEYS = ["maison", "vitd", "zinc", "kiwi", "lait", "colla", "dents", "taie", "run"];

test("mercredi noté le matin reste « aujourd'hui » à 0 h 45 et à 4 h 59, puis se vide à 5 h", () => {
  reset(); at("2026-12-23T09:00:00");
  run("skinSet('skinM',skinDay('skinM'),true); skinSet('skinS',skinDay('skinS'),true)");
  for (const k of KEYS) run(`nutTapWeek('${k}')`);
  for (const h of ["2026-12-23T23:59:00", "2026-12-24T00:45:00", "2026-12-24T04:59:00"]) {
    at(h); for (const k of KEYS.concat("skinM", "skinS")) assert.equal(run(`objDayN('${k}')`), 1, k + " " + h);
  }
  at("2026-12-24T05:00:00");
  for (const k of KEYS.concat("skinM", "skinS")) assert.equal(run(`objDayN('${k}')`), 0, k + " à 5 h");
});

test("noté à 0 h 45 le jeudi = mercredi ; à 5 h = jeudi", () => {
  reset(); at("2026-12-24T00:45:00");
  for (const k of KEYS) run(`nutTapWeek('${k}')`);
  run("skinSet('skinM',skinFreeDay('skinM'),true); creaAddPrise(creaNowDay())");
  for (const k of KEYS) assert.equal(run(`objDayAt('${k}','2026-12-23')+'/'+objDayAt('${k}','2026-12-24')`), "1/0", k);
  assert.equal(run("skinOn('skinM','2026-12-23')+'/'+skinOn('skinM','2026-12-24')"), "true/false");
  assert.equal(run("creaPrises('2026-12-23')+'/'+creaPrises('2026-12-24')"), "1/0");
  assert.equal(run("objDayStep('zinc','2026-12-24',1)"), false, "jeudi n'a pas commencé");
  at("2026-12-24T05:00:00"); run("nutTapWeek('zinc')");
  assert.equal(run("objDayAt('zinc','2026-12-24')"), 1);
});

test("nuit de dimanche à lundi : avant 5 h, la semaine qui se termine ; retrait compris", () => {
  reset(); at("2026-12-28T01:30:00");
  for (const k of KEYS) run(`nutTapWeek('${k}')`);
  for (const k of KEYS) assert.equal(run(`nutWeekCount('${k}','2026-12-21')+'/'+nutWeekCount('${k}','2026-12-28')+'/'+objDayAt('${k}','2026-12-27')`), "1/0/1", k);
  run("nutUntapWeek('zinc')");
  assert.equal(run("nutWeekCount('zinc','2026-12-21')+'/'+objDayAt('zinc','2026-12-27')"), "0/0");
  at("2026-12-28T05:00:00"); run("nutTapWeek('zinc')");
  assert.equal(run("nutWeekCount('zinc','2026-12-21')+'/'+nutWeekCount('zinc','2026-12-28')"), "0/1");
});
