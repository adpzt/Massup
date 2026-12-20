// (20/12) DA « Courant » · Détente (étirements) : accueil, plan ajusté à la journée, geste guidé, routine du soir, choix des exos.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const O = { scroll: '#dzOverlay .as-scroll' };
const LAST = "dzOpen();var l=dzRecentLogs()[0];if(!l)throw new Error('ECHEC pas de séance');dzFromLog(l.id)";
module.exports = [
  ['c_dz_home', [DA, "dzOpen()"], O],
  ['c_dz_plan', [DA, LAST], O],
  ['c_dz_run', [DA, LAST, "dzStartRun()"], O],
  ['c_dz_routine', [DA, "dzOpen();dzOpenRoutine('pm')"], O],
  ['c_dz_step', [DA, "dzOpen();dzOpenStep('chin','home')"], O],
  ['c_dz_pick', [DA, "dzOpen();dzGoto('pick')"], O],
];
