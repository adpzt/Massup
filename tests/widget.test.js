"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const handler = require("../api/widget");
const { buildWidget } = handler;

// Heure de Paris en hiver = UTC+1
const at = (iso) => new Date(iso + "+01:00");
const plan = { routine: { days: [1, 2, 4, 6], run: [2, 6], from: "2026-12-14" } };
const logs = [
  { date: "2026-12-10", sessions: ["s2"] },
  { date: "2026-12-13", sessions: ["s1", "exo:abduct"] }
];
const fresh = "2026-12-15T12:00:00Z";
const base = (over) => Object.assign({ db: { plan, logs, sleepLog: {}, bodyWeight: [], profile: { weekGoal: 4 } }, health: [], stateUpdatedAt: fresh, healthLastAt: Date.parse(fresh) }, over);

function response() {
  return {
    headers: {}, statusCode: 200,
    setHeader(n, v) { this.headers[n] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

test("rejects a missing or malformed code without touching the database", async () => {
  const res = response();
  await handler({ method: "GET", query: { t: "x" } }, res);
  assert.equal(res.statusCode, 401);
  assert.equal(res.headers["Cache-Control"], "no-store");
});

test("morning asks to weigh in first, then to log the night", () => {
  let w = buildWidget(base({ now: at("2026-12-15T07:10:00") }));
  assert.equal(w.phase, "matin");
  assert.equal(w.title, "Pèse-toi");
  w = buildWidget(base({ now: at("2026-12-15T07:10:00"), health: [{ d: "2026-12-15", k: "bw_kg", v: 75.4, updated_at: fresh }] }));
  assert.equal(w.title, "Note ta nuit");
  w = buildWidget(base({ now: at("2026-12-15T07:10:00"), db: Object.assign(base().db, { bodyWeight: [{ date: "2026-12-15" }], sleepLog: { "2026-12-14": { bed: "00:00" } } }) }));
  assert.equal(w.title, "Aujourd'hui : PULL"); // dernière séance = PUSH → PULL ; mardi = course
  assert.match(w.body, /course 25 min/);
});

test("16 h on a planned day announces the session, then congratulates once done", () => {
  let w = buildWidget(base({ now: at("2026-12-15T17:00:00") }));
  assert.equal(w.phase, "seance");
  assert.equal(w.title, "PULL ce soir");
  assert.equal(w.tone, "pull");
  const db = Object.assign(base().db, { logs: logs.concat({ date: "2026-12-15", sessions: ["s2"] }) });
  w = buildWidget(base({ now: at("2026-12-15T19:30:00"), db }));
  assert.equal(w.title, "PULL fait ✓");
  assert.equal(w.week.done, 1); // le 13/12 (dimanche) compte dans la semaine d'avant
});

test("rest day evening counts the missing steps", () => {
  const w = buildWidget(base({ now: at("2026-12-16T18:00:00"), health: [{ d: "2026-12-16", k: "steps", v: 5600, updated_at: fresh }] }));
  assert.equal(w.title, "Repos");
  assert.match(w.body, /2 400 pas/);
  assert.equal(w.steps.v, 5600);
});

test("bedtime phases and the next switch time", () => {
  let w = buildWidget(base({ now: at("2026-12-15T22:05:00") }));
  assert.equal(w.title, "Mélatonine");
  assert.equal(w.next, at("2026-12-15T23:30:00").toISOString());
  w = buildWidget(base({ now: at("2026-12-16T00:40:00") }));
  assert.equal(w.phase, "nuit");
  assert.match(w.body, /Demain : repos/); // mercredi 16 = repos
  assert.equal(w.next, at("2026-12-16T06:00:00").toISOString());
});

test("warns when nothing was updated for two days, except at night", () => {
  const old = Date.parse("2026-12-12T10:00:00Z");
  let w = buildWidget(base({ now: at("2026-12-15T11:00:00"), healthLastAt: old }));
  assert.match(w.alert, /Pas de ↻ depuis 3 jours/);
  w = buildWidget(base({ now: at("2026-12-16T01:00:00"), healthLastAt: old }));
  assert.equal(w.alert, null);
});

test("season countdown before the cut", () => {
  const w = buildWidget(base({ now: at("2026-12-15T11:00:00") }));
  assert.equal(w.kicker, "Prise de masse · J-20");
});
