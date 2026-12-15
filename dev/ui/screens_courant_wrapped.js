// Lecteur plein écran wrapped.js : pages principales figées à un instant donné, avec des données 100 % FICTIVES.
// Chargé par screens.js. L'ouverture (31/12 → 01/01) est vérifiée à part : node dev/ui/wrapped_check.js
const { demo, texte } = require('./wrapped_demo');
const DA = "localStorage.setItem('massup_da','courant');applyDA()";
const at = (page, t, c) => [DA, `WRAPPED.preview(${JSON.stringify(demo())},{page:'${page}',t:${t},content:${JSON.stringify(c || texte)}});new Promise(r=>setTimeout(r,500))`];
module.exports = [
  ['c_2027_01_ouverture', at('ouverture', 2500)], ['c_2027_01_ouverture_fin', at('ouverture', 6200)], ['c_2027_02_premier', at('premier', 5500)], ['c_2027_03_calme', at('t_calme', 6300)],
  ['c_2027_04_seances', at('seances', 2400)], ['c_2027_04_seances_fin', at('seances', 6600)], ['c_2027_05_pas', at('pas', 6000)], ['c_2027_06_fissure', at('t_fissure', 4300)], ['c_2027_06_fissure_fin', at('t_fissure', 9500)],
  ['c_2027_07_effacement', at('t_effacement', 2300)], ['c_2027_07_effacement_fin', at('t_effacement', 8900)], ['c_2027_08_tonnes', at('tonnes', 5000)], ['c_2027_09_echec', at('echec', 2900)], ['c_2027_09_echec_fin', at('echec', 7000)],
  ['c_2027_10_top5', at('top5', 6500)], ['c_2027_11_duo', at('t_duo', 5900)], ['c_2027_12_messages', at('t_messages', 4800)], ['c_2027_12_messages_fin', at('t_messages', 12000)],
  ['c_2027_13_double', at('double', 1500)], ['c_2027_13_double_fin', at('double', 9000)], ['c_2027_14_tractions', at('tractions', 6400)], ['c_2027_15_notes', at('notes', 1500)], ['c_2027_15_notes_fin', at('notes', 6800)],
  ['c_2027_16_horloge', at('horloge', 6700)], ['c_2027_17_montee', at('montee', 4200)], ['c_2027_17_montee_fin', at('montee', 8900)], ['c_2027_18_kilos', at('kilos', 9000)], ['c_2027_19_fin', at('fin', 4600)], ['c_2027_19_fin_fin', at('fin', 9500)], ['c_2027_20_affiche', at('affiche', 1500)],
];
