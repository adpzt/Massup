// Données FICTIVES (aucune vraie donnée) pour l'aperçu de wrapped.js. Déterministe : mêmes captures à chaque passe.
const iso = d => d.toISOString().slice(0, 10);
function demo() {
  const day = (m, d) => new Date(Date.UTC(2026, m - 1, d)), logs = [], bodyWeight = [], health = {}, types = ['s1', 's2', 's3'];
  let k = 0;
  for (let t = day(3, 5), i = 0; t <= day(12, 30); t = new Date(+t + 864e5), i++) {
    const d = iso(t); health[d] = { steps: 3000 + (i * 1373) % 8000 }; if (d === '2026-06-14') health[d].steps = 24680;
    if (i % 9 === 0) bodyWeight.push({ date: d, weight_kg: +(58.4 + i * .031 + Math.sin(i / 14) * .5).toFixed(1) });
    if ([0, 2, 4].includes(i % 7) && !(i > 60 && i < 72)) {
      const s = types[k % 3], l = { id: 'D' + i, date: d, time: (k % 9 ? '18' : k % 2 ? '08' : '21') + ':' + String((k * 7) % 60).padStart(2, '0'), sessions: [s], energy: 3, feeling: 4 };
      if (i > 110) {
        const g = { s1: [['dev_incline', 8, 'kg/côté'], ['chestpress_v', 25, 'kg'], ['pecdeck', 20, 'kg'], ['elev_lat', 3, 'kg/main']], s2: [['tirage_vert', 25, 'kg'], ['rowing_pb', 20, 'kg'], ['face_pull', 10, 'kg'], ['curl_marteau', 6, 'kg']], s3: [['leg_press', 45, 'kg'], ['mollets', 30, 'kg'], ['hip_thrust', 30, 'kg']] }[s];
        l.duration_min = 60 + (k * 11) % 40;
        l.live = { note20: 13 + (k * 5) % 8, exos: g.slice(0, k % 4 ? 4 : 3).map(([key, w, unite]) => ({ key, unite, w, n: 4, status: 'done', sets: [0, 1, 2, 3].map(j => ({ w: Math.round(w * (1.3 + i / 330)), reps: 8 + (j + k) % 4, feel: ['ok', 'dur', 'dur', 'echec'][(j + (k % 3 ? 0 : 1)) % 4] })) })) };
      }
      logs.push(l); k++;
    }
  }
  const W = (...a) => a.map(([date, val]) => ({ date, val }));
  return { profile: { name: 'Camille' }, logs, bodyWeight, health, weights: { dev_incline: W(['2026-03-05', 8]), chestpress_v: W(['2026-03-05', 25]), tirage_vert: W(['2026-03-05', 25]), pecdeck: W(['2026-03-05', 20]), elev_lat: W(['2026-03-10', 3]), rowing_pb: W(['2026-03-05', 20]), leg_press: W(['2026-03-05', 45]), mollets: W(['2026-03-05', 30]), traction_assist: W(['2026-06-01', 40], ['2026-08-10', 25], ['2026-10-10', 12]) } };
}
// Textes de démonstration (faux) : mêmes gabarits que le contenu privé
const texte = {
  ordre: ['ouverture', 'premier', 't_calme', 'seances', 'pas', 't_fissure', 't_effacement', 'tonnes', 'echec', 'top5', 't_duo', 't_messages', 'double', 'tractions', 'notes', 'horloge', 'montee', 'kilos', 'fin', 'affiche'],
  pas: { titre: 'Juin, ailleurs.', note: 'Texte de démonstration sur deux lignes, pour vérifier la place disponible en bas.' },
  kilos: { note: 'Une note de démonstration, deux phrases. Pas plus longue que ça.' },
  fin: { lignes: ['Une phrase de démonstration un peu longue.', '{{depart}} kilos. Puis {{poids}}.'], fin: 'C’est là.', note: 'Une dernière ligne de démonstration.' },
  textes: {
    t_calme: { type: 'calme', lignes: ['Première phrase.', 'Deuxième.', 'Troisième phrase, celle qui porte la page.'] },
    t_fissure: { type: 'fissure', mot: 'Juillet.', lignes: ['Première ligne de démonstration.', 'Deuxième ligne, un peu plus longue que la première.', 'Troisième ligne.'], fin: 'La phrase qui répare le mot.', note: 'Une précision chiffrée, en petit.' },
    t_effacement: { type: 'effacement', lignes: ['Première ligne de démonstration, assez longue.', 'Deuxième ligne.', 'Troisième.'], fin: 'Ce qui reste.' },
    t_duo: { type: 'duo', date: '12 septembre', texte: '« une citation courte, à deux »', note: 'Une précision.' },
    t_messages: { type: 'messages', titre: 'Automne. Hiver.', intro: 'Une phrase pour situer le moment, en deux lignes.', messages: [{ d: '1er octobre', t: '« un message court »' }, { d: '2 octobre', t: '« un message un peu plus long que le premier »' }, { d: '3 octobre', t: '« encore un »' }], fin: { d: '4 octobre', t: '« le message qui change tout, plus long que les autres »' } },
  },
};
module.exports = { demo, texte };
