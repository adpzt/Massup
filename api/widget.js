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
const ART_BASE = "https://massup-five.vercel.app/widget/"; // fonds « aurore » : ART_BASE + humeur + "-s.jpg" (petit) ou "-m.jpg" (moyen)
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
  // Variante du jour : change chaque jour, stable dans la journée (pas de clignotement d'un rafraîchissement à l'autre)
  const pick = (key, arr) => {
    let h = 0;
    const str = today + key;
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    return arr[h % arr.length];
  };
  const S = { PUSH: "push", PULL: "pull", LEGS: "legs" };
  const E = { PUSH: "🔥", PULL: "💪", LEGS: "🦵" };
  const left = steps.v != null ? Math.max(0, STEP_GOAL - steps.v) : null;
  const rank = Math.min(weekDone + (doneToday ? 0 : 1), 9);
  const nth = (rank === 1 ? "1re" : rank + "e") + " de la semaine";
  // Titres : 18 caractères au plus, pas de point final sauf entre deux phrases.
  // « | » = retour à la ligne du petit widget (remplacé par une espace ailleurs).
  let st; // { key, mood, emoji, title, sub }

  if (alert && phase !== "nuit") {
    const d = Math.floor((now.getTime() - oldest) / 86400000);
    st = { key: "stale", mood: "alert", emoji: "👀", title: pick("stale", ["Tu|m'ignores ?", d + " jours|sans toi", "Allô ?|Ici MASSUP"]), sub: "Touche pour synchro" };
  } else if (phase === "matin" && !weighed) {
    st = sechePrep
      ? { key: "inbody", mood: "gold", emoji: "📏", title: "Pesée|InBody", sub: "À jeun + photos" }
      : { key: "weigh", mood: "gold", emoji: "🫣", title: pick("weigh", ["Balance|d'abord", "Pèse-toi|d'abord", "La balance|attend"]), sub: "À jeun, puis touche" };
  } else if (phase === "matin" && !nightNoted) {
    st = { key: "night", mood: "dawn", emoji: "🥱", title: pick("night", ["Bien|dormi ?", "Raconte|ta nuit", "Alors,|la nuit ?"]), sub: "10 s dans l'app" };
  } else if (doneToday && phase !== "coucher" && phase !== "nuit") {
    st = { key: "done", mood: "gold", emoji: "🏆", title: pick("done", ["Machine", "Validé", "Propre", "Ça,|c'est fait"]), sub: doneName + " fait · " + weekDone + "/" + weekGoal };
  } else if (phase === "matin" || (phase === "journee" && planned && c.minute < 12 * 60)) {
    const T = { PULL: ["Ce soir :|le dos", "Le dos,|ce soir", "Jour|de dos"], PUSH: ["Ce soir :|pecs", "Pecs,|ce soir", "Jour|de pecs"], LEGS: ["Ce soir :|jambes", "Jambes,|ce soir"] };
    st = planned
      ? { key: "today", mood: S[nextName], emoji: E[nextName], title: pick("today", T[nextName]), sub: runToday ? "+ 25 min de course" : nth }
      : { key: "rest", mood: "run", emoji: "🏃", title: pick("restam", ["Jour off", "Repos.|Mais marche", "Pas de|salle"]), sub: "Vise " + fmtInt(STEP_GOAL) + " pas" };
  } else if (phase === "journee") {
    st = { key: "water", mood: "water", emoji: "💧",
      title: pick("water" + Math.floor(c.minute / 120), ["Glou|glou", "Bois|un coup", "Ta gourde|pleure", "Un grand|verre", "Hydrate-toi"]),
      sub: planned ? "Séance ce soir" : "Et marche un peu" };
  } else if (phase === "seance") {
    if (planned) {
      const T = { PULL: ["Le dos|t'attend", "On tire|ce soir", "PULL.|Pas de négo"], PUSH: ["On pousse|ce soir", "Les pecs|attendent", "PUSH.|Pas de négo"], LEGS: ["Jambes|ce soir", "LEGS.|Pas de négo"] };
      st = { key: "go", mood: S[nextName], emoji: E[nextName], title: pick("go", T[nextName]), sub: runToday ? "+ 25 min de course" : nth };
    } else if (left != null && left > 0) {
      st = { key: "walk", mood: "run", emoji: "🏃", title: pick("walk", ["Petite|marche ?", "Va marcher|un peu", "Bouge|un peu"]), sub: "Encore " + fmtInt(left) + " pas" };
    } else {
      st = { key: "rest", mood: "sig", emoji: "🛋️", title: pick("restpm", ["Jour off.|Profite", "Repos|mérité", "Récup|en cours"]),
        sub: steps.v != null ? fmtInt(steps.v) + " pas aujourd'hui" : "Le muscle se répare" };
    }
  } else if (phase === "coucher") {
    st = { key: "melato", mood: "sleep", emoji: "🌙", title: pick("melato", ["Mélato,|puis dodo", "Range ce|téléphone", "Lumière|basse"]), sub: "Au lit à 23 h 30" };
  } else {
    st = { key: "bed", mood: "deep", emoji: "😴", title: pick("bed", ["Au lit", "Dodo.|Vraiment", "Dors,|ça pousse", "Ferme ce|téléphone"]), sub: plannedTomorrow ? "Demain : séance" : "Demain : repos" };
  }

  return {
    ok: true, v: 2, now: now.toISOString(), phase, state: st.key, mood: st.mood, emoji: st.emoji,
    title: st.title.replace(/\|/g, " "), titleSmall: st.title.replace(/\|/g, "\n"), sub: st.sub, alert: !!alert,
    steps, week: { done: weekDone, goal: weekGoal }, next: next.toISOString(), tap: HEALTH_SHORTCUT,
    art: ART_BASE + st.mood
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
