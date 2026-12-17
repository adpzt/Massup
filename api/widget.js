"use strict";
// ─────────────────────────────────────────────────────────────
// 📱 /api/widget?t=CODE — « le message du moment » pour le widget compagnon de l'écran d'accueil (15/12/2026).
// Demande d'Adrien : un widget qui change selon l'heure et ses données (matin : pesée, nuit · journée : eau ·
// 16 h : séance prévue · 22 h : mélatonine · 23 h 30 : dodo · alerte si rien n'a été mis à jour depuis 2 jours),
// en AFFICHAGE SEUL (aucune écriture). Toute la logique vit ici ; le widget (Scriptable, ou plus tard un widget
// Claude) ne fait qu'afficher le JSON.
// Le code (t) est celui du raccourci « MASSUP Santé » (table health_tokens) : il désigne le compte.
// Lecture seule, clé service côté serveur (variable Vercel), jamais de poids ni de chiffre de santé sensible renvoyé.
// ─────────────────────────────────────────────────────────────

const SUPABASE_URL = (process.env.SUPABASE_URL || "https://xtcmvbzjcpewivhnvvwz.supabase.co").replace(/\/+$/, "");
const REST_URL = SUPABASE_URL + "/rest/v1/";
const TZ = "Europe/Paris";
const STEP_GOAL = 8000; // objectif du jour (steps.js : 8 000 vert, 10 000 gold)
const HEALTH_SHORTCUT = "shortcuts://run-shortcut?name=" + encodeURIComponent("MASSUP Santé");
// Saisons : copie de saison.js (SAISON) — à garder en phase si les dates changent.
const SEASONS = [
  { id: "masse", label: "Prise de masse", start: "2026-03-01", end: "2026-12-16" },
  { id: "stab", label: "Stabilisation", start: "2026-12-17", end: "2027-01-03" },
  { id: "seche", label: "Sèche", start: "2027-01-04", end: "2027-06-01" }
];
const SESSION_NAMES = { s1: "PUSH", s2: "PULL", s3: "LEGS" };
// Bornes des phases, en minutes depuis minuit (heure de Paris)
const PHASES = [
  { id: "nuit", from: 0 },
  { id: "matin", from: 6 * 60 },
  { id: "journee", from: 10 * 60 },
  { id: "seance", from: 16 * 60 },
  { id: "coucher", from: 22 * 60 },
  { id: "nuit", from: 23 * 60 + 30 }
];
const STALE_MS = 48 * 3600 * 1000;

async function rest(path) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  const response = await fetch(REST_URL + path, { headers: { apikey: key, Authorization: "Bearer " + key } });
  const text = await response.text();
  if (!response.ok) throw new Error("Supabase REST " + response.status + ": " + text.slice(0, 200));
  return text ? JSON.parse(text) : [];
}

function parisClock(now) {
  const p = new Intl.DateTimeFormat("en", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", weekday: "short",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  }).formatToParts(now).reduce((o, x) => { if (x.type !== "literal") o[x.type] = x.value; return o; }, {});
  return {
    date: p.year + "-" + p.month + "-" + p.day,
    dow: { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[p.weekday],
    minute: Number(p.hour) * 60 + Number(p.minute),
    second: Number(p.second)
  };
}

function addDays(date, n) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) { return Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 86400000); }
function hhmm(date) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(date).replace(":", " h ");
}
function fmtInt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

function hasWorkout(log) {
  return !!log && ((Array.isArray(log.sessions) && log.sessions.length > 0) || !!log.sid || (Array.isArray(log.exos) && log.exos.length > 0));
}
function sessionOf(log) {
  const ids = Array.isArray(log.sessions) ? log.sessions : [];
  const id = ids.find((s) => SESSION_NAMES[s]) || log.sid;
  return SESSION_NAMES[id] || null;
}
// Même règle que push-dispatch.js : date posée à la main, sinon routine hebdo (DB.plan.routine)
function isPlanned(db, date) {
  const plan = db.plan || {};
  const entry = plan[date];
  if (entry) return !entry.del;
  const r = plan.routine;
  if (!r || r.del || !Array.isArray(r.days)) return false;
  const dow = new Date(date + "T12:00:00Z").getUTCDay();
  return date >= (r.from || "") && r.days.includes(dow);
}
// Salle qui ferme plus tôt (24 et 31/12), même règle que push-dispatch.js
function earlyClose(db, date) {
  const e = (db.plan || {}).early, d = e && !e.del && e.days && e.days[date];
  return d && d.close && isPlanned(db, date) ? d : null;
}
function isRunDay(db, date) {
  const r = (db.plan || {}).routine;
  if (!r || r.del || !Array.isArray(r.run)) return false;
  return isPlanned(db, date) && r.run.includes(new Date(date + "T12:00:00Z").getUTCDay());
}
function seasonAt(date) { return SEASONS.find((s) => s.start <= date && date <= s.end) || null; }

// Message du moment — fonction pure (testée dans tests/widget.test.js)
function buildWidget(input) {
  const now = input.now || new Date();
  const db = input.db || {};
  const health = Array.isArray(input.health) ? input.health : [];
  const c = parisClock(now);
  const today = c.date, yesterday = addDays(today, -1), tomorrow = addDays(today, 1);

  // Phase et prochaine bascule
  let idx = 0;
  PHASES.forEach((p, i) => { if (c.minute >= p.from) idx = i; });
  const phase = PHASES[idx].id;
  const nextFrom = idx + 1 < PHASES.length ? PHASES[idx + 1].from : 24 * 60 + PHASES[1].from;
  const next = new Date(now.getTime() + ((nextFrom - c.minute) * 60 - c.second) * 1000);

  // Séances
  const logs = (Array.isArray(db.logs) ? db.logs : []).filter(hasWorkout);
  const todayLog = logs.filter((l) => l.date === today).pop() || null;
  const doneToday = !!todayLog;
  const lastGym = logs.filter((l) => l.date < today && ["PUSH", "PULL"].includes(sessionOf(l))) // alternance PUSH / PULL (un LEGS au milieu ne la change pas), comme la carte du jour de l'app
    .sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
  const lastName = lastGym ? sessionOf(lastGym) : null;
  const nextName = lastName === "PUSH" ? "PULL" : "PUSH";
  const doneName = todayLog ? (sessionOf(todayLog) || "Séance") : null;
  const monday = addDays(today, -((c.dow + 6) % 7));
  const weekDone = new Set(logs.filter((l) => l.date >= monday && l.date <= today).map((l) => l.date)).size;
  const weekGoal = Number((db.profile || {}).weekGoal) || 4;
  const early = earlyClose(db, today);
  const planned = isPlanned(db, today) && !(early && c.minute >= 12 * 60); // trop tard : la salle va fermer
  const runToday = isRunDay(db, today);
  const plannedTomorrow = isPlanned(db, c.minute < 6 * 60 ? today : tomorrow); // après minuit, « demain » = la journée qui vient

  // Pesée du jour (app ou balance via Santé), nuit d'hier notée
  const bw = Array.isArray(db.bodyWeight) ? db.bodyWeight : [];
  const weighed = bw.some((e) => e && e.date === today) || health.some((h) => h.k === "bw_kg" && h.d === today);
  const nightNoted = !!(db.sleepLog && db.sleepLog[yesterday]);

  // Pas (dernière valeur reçue du raccourci)
  const stepRow = health.filter((h) => h.k === "steps" && h.d === today)[0] || null;
  const steps = stepRow
    ? { v: Math.round(Number(stepRow.v) || 0), goal: STEP_GOAL, at: stepRow.updated_at ? hhmm(new Date(stepRow.updated_at)) : null }
    : { v: null, goal: STEP_GOAL, at: null };

  // Fraîcheur : dernière mise à jour de l'app et du raccourci Santé
  const healthAt = health.reduce((m, h) => Math.max(m, h.updated_at ? Date.parse(h.updated_at) : 0), Number(input.healthLastAt) || 0);
  const appAt = input.stateUpdatedAt ? Date.parse(input.stateUpdatedAt) : 0;
  const oldest = Math.min(appAt || 0, healthAt || 0);
  let alert = null;
  if (phase !== "nuit" && oldest && now.getTime() - oldest > STALE_MS) {
    const d = Math.floor((now.getTime() - oldest) / 86400000);
    alert = d >= 2;
  }

  const sechePrep = today >= "2027-01-03" && today <= "2027-01-04";
  const MOOD = { PUSH: "push", PULL: "pull", LEGS: "legs" };
  const NAME = { PUSH: "Push", PULL: "Pull", LEGS: "Legs" };
  const MUSCLES = { PUSH: "Pecs · épaules · triceps", PULL: "Dos · biceps", LEGS: "Quadris · fessiers" };
  const SHORT = { PUSH: "Pecs · épaules", PULL: "Dos · biceps", LEGS: "Quadris" }; // petit format
  const left = steps.v != null ? Math.max(0, STEP_GOAL - steps.v) : null;
  // Compteurs (barre seulement quand le chiffre a du sens : pas, séances de la semaine — décision d'Adrien du 15/12)
  const weekStat = { val: String(weekDone), of: "/" + weekGoal, u: "séances" };
  const weekBar = weekDone / weekGoal;
  const stepStat = steps.v != null ? { val: fmtInt(steps.v), of: "/" + fmtInt(STEP_GOAL), u: "pas" } : null;
  const stepBar = steps.v != null ? steps.v / STEP_GOAL : null;
  const sessFoot = (n) => (runToday ? { ic: "dumb", t: "+ cardio 25 min", ts: "+ cardio 25 min" } : { ic: "dumb", t: MUSCLES[n], ts: SHORT[n] });

  // ① Le moment : change selon l'heure. Titres directs (« Viens te peser », pas de jeu de mots), 2 lignes.
  let m;
  if (alert && phase !== "nuit") {
    const d = Math.floor((now.getTime() - oldest) / 86400000);
    m = { key: "stale", mood: "alert", title: ["Ouvre", "MASSUP"], foot: { ic: "ref", t: "Rien de neuf depuis " + d + " jours", ts: "Rien depuis " + d + " jours" } };
  } else if (phase === "matin" && !weighed) {
    m = sechePrep
      ? { key: "inbody", mood: "gold", title: ["Pesée", "InBody"], foot: { ic: "ruler", t: "À jeun + mensurations + photos", ts: "À jeun + photos" } }
      : { key: "weigh", mood: "gold", title: ["Viens", "te peser"], foot: { ic: "scale", t: "À jeun, avant le café" } };
  } else if (phase === "matin" && !nightNoted) {
    m = { key: "night", mood: "som", title: ["Note", "ta nuit"], foot: { ic: "moon", t: "10 secondes dans MASSUP", ts: "10 s dans MASSUP" } };
  } else if (doneToday && phase !== "coucher" && phase !== "nuit") {
    const n = sessionOf(todayLog);
    m = { key: "done", mood: "gold", title: [n ? NAME[n] : "Séance", "validé" + (n ? "" : "e")], stat: weekStat, bar: weekBar, seg: weekGoal, foot: { ic: "trophy", t: "Bien joué. Mange bien ce soir", ts: "Bien joué" } };
  } else if (phase === "matin" || (phase === "journee" && planned && c.minute < 12 * 60)) {
    m = planned
      ? { key: "today", mood: MOOD[nextName], title: [NAME[nextName], early ? "avant midi" : "ce soir"], stat: weekStat, bar: weekBar, seg: weekGoal, foot: early ? { ic: "dumb", t: "La salle ferme à " + Number(early.close.slice(0, 2)) + " h", ts: "Ferme à " + Number(early.close.slice(0, 2)) + " h" } : sessFoot(nextName) }
      : { key: "rest", mood: "run", title: ["Jour", "off"], foot: { ic: "walk", t: "Vise " + fmtInt(STEP_GOAL) + " pas" } };
  } else if (phase === "journee") {
    m = { key: "water", mood: "sig", title: ["Bois", "un verre"], // pas de compteur : une barre bleue sous « Bois un verre » se lirait comme une jauge d'eau
      foot: planned ? { ic: "dumb", t: NAME[nextName] + " ce soir" } : { ic: "drop", t: "Et marche un peu" } };
  } else if (phase === "seance") {
    if (planned) m = { key: "go", mood: MOOD[nextName], title: ["Va faire", "ton " + NAME[nextName]], stat: weekStat, bar: weekBar, seg: weekGoal, foot: sessFoot(nextName) };
    else if (left != null && left > 0) m = { key: "walk", mood: "run", title: ["Va", "marcher"], stat: stepStat, bar: stepBar, foot: { ic: "steps", t: "Environ " + Math.max(5, Math.round(left / 500) * 5) + " min" } };
    else m = { key: "rest", mood: "run", title: ["Jour", "off"], stat: stepStat, bar: stepBar, foot: { ic: "leaf", t: "Récup en cours" } };
  } else if (phase === "coucher") {
    m = { key: "melato", mood: "som", title: ["Prends", "ta mélato"], foot: { ic: "moon", t: "Au lit à 23 h 30" } };
  } else {
    m = { key: "bed", mood: "deep", title: ["Va", "dormir"], foot: { ic: "moon", t: plannedTomorrow ? "Demain : séance" + (earlyClose(db, c.minute < 6 * 60 ? today : tomorrow) ? " avant midi" : "") : "Demain : repos" } };
  }

  // ② Pas : le compteur du jour (remplace Macadam)
  const pas = steps.v == null
    ? { key: "pas", mood: "run", title: ["Tes pas", "à jour ?"], foot: { ic: "ref", t: "Touche pour synchroniser", ts: "Touche pour synchro" } }
    : { key: "pas", mood: "run", title: left > 0 ? ["Encore", fmtInt(left) + " pas"] : ["Objectif", "atteint"], stat: stepStat, bar: stepBar,
      hero: { val: fmtInt(steps.v), sub: left > 0 ? "sur " + fmtInt(STEP_GOAL) + " pas" : "pas, objectif atteint", at: steps.at },
      foot: { ic: "steps", t: steps.at ? "Mis à jour à " + steps.at : "Aujourd'hui" } };

  // ③ Semaine : prochaine séance + séances de la semaine
  let nextDay = null;
  for (let i = doneToday ? 1 : 0; i < 8 && nextDay === null; i++) if (isPlanned(db, addDays(today, i))) nextDay = i;
  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const when = nextDay === 0 ? "ce soir" : nextDay === 1 ? "demain" : nextDay != null ? DAYS[new Date(addDays(today, nextDay) + "T12:00:00Z").getUTCDay()] : null;
  const upcoming = doneToday ? (sessionOf(todayLog) === "PUSH" ? "PULL" : "PUSH") : nextName;
  const semaine = doneToday
    ? { key: "semaine", mood: when ? MOOD[upcoming] : "gold", title: [(sessionOf(todayLog) ? NAME[sessionOf(todayLog)] : "Séance") + " fait", when ? "· " + NAME[upcoming] + " " + when : ""].filter(Boolean), stat: weekStat, bar: weekBar, seg: weekGoal, foot: { ic: when ? "dumb" : "trophy", t: sessionOf(todayLog) ? NAME[sessionOf(todayLog)] + " fait" : "Séance faite" } }
    : { key: "semaine", mood: MOOD[upcoming], title: when ? [NAME[upcoming], when] : ["Pas de", "séance prévue"], stat: weekStat, bar: weekBar, seg: weekGoal, foot: { ic: "dumb", t: MUSCLES[upcoming], ts: SHORT[upcoming] } };
  if (doneToday && when) semaine.title = [NAME[upcoming], when];

  return {
    ok: true, v: 3, now: now.toISOString(), phase, state: m.key, alert: !!alert,
    // écran verrouillé et anciennes versions du script : texte seul
    title: m.title.join(" "), sub: m.foot ? m.foot.t : "",
    cards: { moment: m, pas, semaine },
    steps, week: { done: weekDone, goal: weekGoal }, next: next.toISOString(), tap: HEALTH_SHORTCUT
  };
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ ok: false, error: "GET seulement" }); }
  const token = String((req.query && req.query.t) || "").trim();
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(token)) return res.status(401).json({ ok: false, error: "Code manquant ou invalide" });
  try {
    const owners = await rest("health_tokens?" + new URLSearchParams({ token: "eq." + token, select: "user_id,app", limit: "1" }));
    if (!owners.length) return res.status(401).json({ ok: false, error: "Code inconnu" });
    const uid = owners[0].user_id;
    if (owners[0].app === "melati") return res.status(200).json({ ok: false, error: "Le widget compagnon n'existe pas encore pour Melati" });
    const now = new Date();
    const from = addDays(parisClock(now).date, -1);
    const [states, health, lastHealth] = await Promise.all([
      rest("user_state?" + new URLSearchParams({
        user_id: "eq." + uid,
        select: "updated_at,plan:data->plan,logs:data->logs,sleepLog:data->sleepLog,bodyWeight:data->bodyWeight,profile:data->profile"
      })),
      rest("health_days?" + new URLSearchParams({ user_id: "eq." + uid, d: "gte." + from, k: "in.(steps,bw_kg)", select: "d,k,v,updated_at" })),
      rest("health_days?" + new URLSearchParams({ user_id: "eq." + uid, select: "updated_at", order: "updated_at.desc", limit: "1" }))
    ]);
    const st = states[0] || {};
    const out = buildWidget({
      now, db: st, health, stateUpdatedAt: st.updated_at,
      healthLastAt: lastHealth[0] && lastHealth[0].updated_at ? Date.parse(lastHealth[0].updated_at) : 0
    });
    const kind = String((req.query && req.query.img) || "");
    if (kind) {
      let card = out.cards[kind] || out.cards.moment;
      // « moment simple » : sans le compteur de pas, quand le widget Pas est aussi sur l'écran (pas de doublon) ;
      // le compteur de séances reste (décision du 15/12 : écran = Moment en moyen + Pas en petit)
      if (req.query.simple === "1" && card.stat && /pas/.test(card.stat.u)) card = Object.assign({}, card, { stat: null, bar: null });
      // Widget moyen en couches (script v4) : fond + textes séparés, voir _widget_render.js
      if (req.query.layers === "1") {
        const layers = await require("./_widget_render").renderLayers(card, req.query.x);
        return res.status(200).json(Object.assign({ ok: true, next: out.next, tap: out.tap, title: out.title }, layers));
      }
      const size = req.query.size === "s" ? "s" : "m";
      const png = await require("./_widget_render").renderPng(card, size, req.query.x);
      res.setHeader("Content-Type", "image/png");
      res.setHeader("X-Widget-Next", out.next);
      return res.status(200).send(png);
    }
    return res.status(200).json(out);
  } catch (e) {
    console.error("[widget]", e && e.message);
    return res.status(500).json({ ok: false, error: "Serveur indisponible" });
  }
};
module.exports.buildWidget = buildWidget;
