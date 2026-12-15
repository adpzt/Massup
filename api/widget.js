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
  { id: "masse", label: "Prise de masse", start: "2026-03-01", end: "2027-01-03" },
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
  const lastGym = logs.filter((l) => l.date < today && sessionOf(l)).sort((a, b) => (a.date < b.date ? -1 : 1)).pop();
  const lastName = lastGym ? sessionOf(lastGym) : null;
  const nextName = lastName === "PUSH" ? "PULL" : "PUSH";
  const doneName = todayLog ? (sessionOf(todayLog) || "Séance") : null;
  const monday = addDays(today, -((c.dow + 6) % 7));
  const weekDone = new Set(logs.filter((l) => l.date >= monday && l.date <= today).map((l) => l.date)).size;
  const weekGoal = Number((db.profile || {}).weekGoal) || 4;
  const planned = isPlanned(db, today);
  const runToday = isRunDay(db, today);
  const plannedTomorrow = isPlanned(db, c.minute < 6 * 60 ? today : tomorrow); // après minuit, « demain » = la journée qui vient
  const sessLabel = nextName + (runToday ? " + course 25 min" : "");
  const weekTxt = "séance " + Math.min(weekDone + (doneToday ? 0 : 1), weekGoal + 3) + "/" + weekGoal + " de la semaine";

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
    alert = (appAt < healthAt ? "MASSUP pas ouverte" : "Pas de ↻") + " depuis " + d + " jours";
  }

  const season = seasonAt(today);
  const sechePrep = today >= "2027-01-03" && today <= "2027-01-04";
  let kicker = season ? season.label : "MASSUP";
  if (season && season.id === "masse") kicker += " · J-" + daysBetween(today, "2027-01-04");
  else if (season) kicker += " · J" + (daysBetween(season.start, today) + 1);

  let tone = phase, title, body, icon = "sparkles"; // icon = nom SF Symbols (iOS)
  if (phase === "matin") {
    if (sechePrep && !weighed) { title = "Pesée InBody"; icon = "scalemass.fill"; body = "À jeun, puis mensurations et photos. Départ de la sèche."; }
    else if (!weighed) { title = "Pèse-toi"; icon = "scalemass.fill"; body = "À jeun, avant de boire. Touche le widget ensuite pour l'envoyer."; }
    else if (!nightNoted) { title = "Note ta nuit"; icon = "bed.double.fill"; body = "Coucher et réveil : 10 secondes dans MASSUP."; }
    else if (doneToday) { title = doneName + " fait ✓"; icon = "checkmark.seal.fill"; tone = "done"; body = "Déjà fait ce matin. " + weekDone + "/" + weekGoal + " cette semaine."; }
    else if (planned) { title = "Aujourd'hui : " + nextName; icon = "dumbbell.fill"; body = (runToday ? "+ course 25 min · " : "") + weekTxt + "."; }
    else { title = "Repos aujourd'hui"; icon = "sunrise.fill"; body = "Objectif : " + fmtInt(STEP_GOAL) + " pas."; }
  } else if (phase === "journee") {
    const waters = ["Un grand verre d'eau", "Remplis ta gourde", "Bois, là, maintenant"];
    title = waters[Math.floor(c.minute / 120) % waters.length];
    icon = "drop.fill";
    if (doneToday) body = doneName + " fait ✓ · " + weekDone + "/" + weekGoal + " cette semaine.";
    else if (planned) body = "Ce soir : " + sessLabel + ".";
    else body = "Journée off : marche un peu.";
  } else if (phase === "seance") {
    if (doneToday) { title = doneName + " fait ✓"; icon = "checkmark.seal.fill"; body = weekDone + "/" + weekGoal + " cette semaine. Mange bien, récupère."; tone = "done"; }
    else if (planned) { title = nextName + " ce soir"; icon = "dumbbell.fill"; body = (runToday ? "+ course 25 min · " : "") + weekTxt + "."; tone = nextName.toLowerCase(); }
    else if (steps.v != null && steps.v < STEP_GOAL) { title = "Repos"; icon = "figure.walk"; body = "Il te manque " + fmtInt(STEP_GOAL - steps.v) + " pas."; }
    else if (steps.v != null) { title = "Repos"; icon = "figure.walk"; body = fmtInt(STEP_GOAL) + " pas atteints ✓"; }
    else { title = "Repos"; icon = "figure.walk"; body = "Marche un peu ce soir."; }
  } else if (phase === "coucher") {
    title = "Mélatonine";
    icon = "moon.stars.fill";
    body = "Lumières basses, écran plus sombre. Au lit vers 23 h 30.";
  } else {
    title = "Au lit.";
    icon = "bed.double.fill";
    body = plannedTomorrow ? "Demain : séance. Le sommeil, c'est là que tu prends." : "Demain : repos. Dors quand même.";
  }

  return {
    ok: true, v: 1, now: now.toISOString(), phase, tone, icon, kicker, title, body, alert,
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
    return res.status(200).json(buildWidget({
      now, db: st, health, stateUpdatedAt: st.updated_at,
      healthLastAt: lastHealth[0] && lastHealth[0].updated_at ? Date.parse(lastHealth[0].updated_at) : 0
    }));
  } catch (e) {
    console.error("[widget]", e && e.message);
    return res.status(500).json({ ok: false, error: "Serveur indisponible" });
  }
};
module.exports.buildWidget = buildWidget;
