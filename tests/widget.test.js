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
const weighedNoted = { bodyWeight: [{ date: "2026-12-15" }], sleepLog: { "2026-12-14": { bed: "00:00" } } };
const base = (over, dbOver) => Object.assign({
  db: Object.assign({ plan, logs, sleepLog: {}, bodyWeight: [], profile: { weekGoal: 4 } }, dbOver || {}),
  health: [], stateUpdatedAt: fresh, healthLastAt: Date.parse(fresh)
}, over);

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

test("morning: weigh in first, then log the night, then today's session", () => {
  let w = buildWidget(base({ now: at("2026-12-15T07:10:00") }));
  assert.equal(w.phase, "matin");
  assert.equal(w.state, "weigh");
  assert.equal(w.cards.moment.mood, "gold");
  assert.equal(w.cards.moment.bar, undefined); // pesée : une phrase, pas de barre (décision 15/12)
  w = buildWidget(base({ now: at("2026-12-15T07:10:00"), health: [{ d: "2026-12-15", k: "bw_kg", v: 75.4, updated_at: fresh }] }));
  assert.equal(w.state, "night");
  w = buildWidget(base({ now: at("2026-12-15T07:10:00") }, weighedNoted));
  assert.equal(w.state, "today");
  assert.equal(w.cards.moment.mood, "pull"); // dernière séance = PUSH → PULL
  assert.match(w.sub, /cardio/); // mardi = course
  assert.deepEqual(w.cards.moment.title, ["Pull", "ce soir"]);
  assert.equal(w.cards.moment.stat.val, "0");
});

test("16 h on a planned day announces the session, then celebrates once done", () => {
  let w = buildWidget(base({ now: at("2026-12-15T17:00:00") }, weighedNoted));
  assert.equal(w.phase, "seance");
  assert.equal(w.state, "go");
  assert.equal(w.cards.moment.mood, "pull");
  assert.deepEqual(w.cards.moment.title, ["Va faire", "ton Pull"]);
  assert.deepEqual(w.cards.semaine.title, ["Pull", "ce soir"]); // jour 0 = aujourd'hui
  w = buildWidget(base({ now: at("2026-12-15T19:30:00") }, Object.assign({}, weighedNoted, { logs: logs.concat({ date: "2026-12-15", sessions: ["s2"] }) })));
  assert.equal(w.state, "done");
  assert.equal(w.week.done, 1); // le 13/12 (dimanche) compte dans la semaine d'avant
  assert.deepEqual(w.cards.moment.title, ["Pull", "validé"]);
  assert.deepEqual(w.cards.semaine.title, ["Push", "jeudi"]);
});

test("rest day evening counts the missing steps", () => {
  const w = buildWidget(base({ now: at("2026-12-16T18:00:00"), health: [{ d: "2026-12-16", k: "steps", v: 5600, updated_at: fresh }] }));
  assert.equal(w.state, "walk");
  assert.equal(w.sub, "Environ 25 min"); // 2 400 pas à ~100 pas/min
  assert.equal(w.cards.moment.bar, 0.7);
  assert.deepEqual(w.cards.pas.title, ["Encore", "2 400 pas"]);
  assert.equal(w.steps.v, 5600);
});

test("daytime water, bedtime phases and the next switch time", () => {
  let w = buildWidget(base({ now: at("2026-12-16T13:00:00") }));
  assert.equal(w.state, "water");
  w = buildWidget(base({ now: at("2026-12-15T22:05:00") }));
  assert.equal(w.state, "melato");
  assert.equal(w.next, at("2026-12-15T23:30:00").toISOString());
  w = buildWidget(base({ now: at("2026-12-16T00:40:00") }));
  assert.equal(w.state, "bed");
  assert.equal(w.sub, "Demain : repos"); // mercredi 16 = repos
  assert.equal(w.cards.moment.bar, undefined);
  assert.equal(w.next, at("2026-12-16T06:00:00").toISOString());
});

test("nags when nothing was updated for two days, except at night", () => {
  const old = Date.parse("2026-12-12T10:00:00Z");
  let w = buildWidget(base({ now: at("2026-12-15T11:00:00"), healthLastAt: old }));
  assert.equal(w.state, "stale");
  assert.equal(w.alert, true);
  w = buildWidget(base({ now: at("2026-12-16T01:00:00"), healthLastAt: old }));
  assert.equal(w.state, "bed");
});

test("renders each card as a 3x PNG", async () => {
  const { renderPng } = require("../api/_widget_render");
  const w = buildWidget(base({ now: at("2026-12-16T18:00:00"), health: [{ d: "2026-12-16", k: "steps", v: 5600, updated_at: fresh }] }));
  for (const [k, size, width] of [["moment", "m", 1014], ["pas", "s", 474], ["semaine", "s", 474]]) {
    const png = await renderPng(w.cards[k], size);
    assert.equal(png.slice(1, 4).toString(), "PNG");
    assert.equal(png.readUInt32BE(16), width);
  }
});

test("medium widget comes as layers: every text tile stays small enough to be sharp in Scriptable", async () => {
  const { renderLayers, TILE_MAX } = require("../api/_widget_render");
  const w = buildWidget(base({ now: at("2026-12-15T17:30:00") }, weighedNoted));
  const L = await renderLayers(w.cards.moment, 3);
  assert.equal(Buffer.from(L.bg, "base64").readUInt16BE(0), 0xffd8); // fond JPEG plein cadre
  const tiles = L.rows.flatMap((r) => (r.c || []).filter((n) => n.k === "img"));
  assert.ok(tiles.length >= 6);
  for (const t of tiles) {
    assert.ok(t.w <= TILE_MAX + 8, "pièce trop large : " + t.w);
    assert.equal(Buffer.from(t.d, "base64").readUInt32BE(16), Math.round(t.w * 3)); // 1 px image = 1 px écran
  }
  for (const r of L.rows) if (r.c) assert.ok(r.c.reduce((s, n) => s + (n.w || n.n || 0), 0) <= 338 - L.pad[1] - L.pad[3], "ligne trop large");
});
