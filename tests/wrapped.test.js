"use strict";
// wrapped.js : date d'ouverture et calculs, sur des données fictives.
const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), vm = require("node:vm");
const { demo, texte } = require("../dev/ui/wrapped_demo.js");
function load() { const c = { console, navigator: {}, setTimeout, clearTimeout, localStorage: { getItem: () => null, setItem() {} } }; vm.createContext(c); vm.runInContext(fs.readFileSync("wrapped.js", "utf8") + ";this.W=WRAPPED", c); return c.W; }
const W = load(), db = (o) => Object.assign({ logs: [], bodyWeight: [], weights: {}, health: {} }, o);
const live = (id, date, sets, x = {}) => ({ id, date, time: "19:00", duration_min: 60, sessions: ["s1"], live: { note20: 18, exos: [Object.assign({ key: "dev_incline", unite: "kg/côté", w: 20, sets }, x)] } });

test("fermé jusqu'au 31/12, en haut du Bilan en janvier, puis dans Progression", () => {
  assert.equal(W._phase(new Date(2026, 11, 31, 23, 59)), "off"); assert.equal(W._phase(new Date(2027, 0, 1, 0, 1)), "bilan");
  assert.equal(W._phase(new Date(2027, 0, 31, 23, 59)), "bilan"); assert.equal(W._phase(new Date(2027, 1, 1, 0, 1)), "progression"); assert.equal(W.bilan(), new Date() < new Date(2027, 0, 1) ? "" : W.bilan());
});
test("séances : ni course seule, ni cardio seul, ni routine maison, ni une autre année", () => {
  const s = W._stats(db({ logs: [{ date: "2026-03-01", sessions: ["s1"] }, { date: "2026-03-02", sessions: [], sport: "course" }, { date: "2026-03-03", sessions: ["exo:cardio_liss"] }, { date: "2026-03-04", sessions: ["sm"] }, { date: "2027-01-01", sessions: ["s2"] }, { date: "2026-03-05", sessions: ["exo:leg_press"] }] }));
  assert.equal(s.n, 2); assert.equal(s.first, "2026-03-01");
});
test("tonnage : deux haltères comptés, assistance exclue ; échecs comptés", () => {
  const s = W._stats(db({ logs: [live(1, "2026-08-01", [{ w: 20, reps: 10, feel: "echec" }, { w: 20, reps: 8, feel: "dur" }]), live(2, "2026-08-03", [{ w: 40, reps: 10, feel: "echec" }], { key: "traction_assist", unite: "kg" })] }));
  assert.equal(s.ton, 720); assert.equal(s.fail, 2); assert.equal(s.sets, 3); assert.equal(s.min, 120);
});
test("charges : 8 répétitions minimum, perf retirée ignorée, départ du contenu prioritaire", () => {
  const d = db({ logs: [live(1, "2026-03-01", [{ w: 20, reps: 8 }]), live(2, "2026-08-02", [{ w: 30, reps: 5 }]), live(3, "2026-08-03", [{ w: 28, reps: 9 }])], weights: { dev_incline: [{ date: "2026-03-01", val: 12 }] }, recHidden: { dev_incline: { 3: { h: 1 } } } });
  assert.deepEqual({ a: W._stats(d).lifts[0].a, b: W._stats(d).lifts[0].b }, { a: 12, b: 20 }); assert.equal(W._stats(d, { departs: { dev_incline: 10 } }).dbl.length, 1); assert.equal(W._stats(d, { exclure: ["dev_incline"] }).lifts.length, 0);
});
test("poids : gain arrondi au dixième supérieur à ,x5, paliers de 5 kg à leur première date", () => {
  const s = W._stats(db({ bodyWeight: [{ date: "2026-03-01", weight_kg: 60.35 }, { date: "2026-05-01", weight_kg: 65.2 }, { date: "2026-06-01", weight_kg: 64 }, { date: "2026-12-30", weight_kg: 70.1 }, { date: "2027-01-02", weight_kg: 90 }] }));
  assert.equal(s.gain, 9.8); assert.equal(s.mois, 10); assert.equal(JSON.stringify(s.caps), JSON.stringify([{ v: 65, d: "2026-05-01" }, { v: 70, d: "2026-12-30" }]));
});
test("base vide ou partielle : aucun plantage", () => { assert.equal(W._stats({}).n, 0); assert.equal(W._stats(null).sets, 0); assert.ok(W._stats(demo(), texte).lifts.length >= 6); });
