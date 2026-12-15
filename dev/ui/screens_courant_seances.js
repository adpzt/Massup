// (16/12) DA « Courant » — zone Séances + fiche d'exo (courant-seances.css). Chargé par screens.js (préfixe c_).
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const GO = "switchView('seances',document.querySelectorAll('.bni')[1])";
const WAIT = (ms) => `new Promise(function(r){ setTimeout(r,${ms}); })`;
// Ouvre « Développé Incliné Haltères » (PUSH) avec 12 reps visées, comme a_exo_reps
const OPEN_EXO = "selectSeance('s1');setRepGoal('dev_incline',12);var b=[].filter.call(document.querySelectorAll('.exbtn'),function(x){return /Développé Incliné Haltères/.test(x.textContent);})[0];b.click();var w=document.getElementById('rval-dev_incline');if(!w||w.value!=='12')throw new Error('reps absentes');";
module.exports = [
  // page Séances : en-tête « Séances 1/4 », tuiles, PUSH ouvert par défaut (panneau sous la 1re rangée)
  ['c_sea_page', [DA, GO], { full: true }],
  // PULL choisi : flèche du panneau à droite ; Others choisi : panneau sous la 2e rangée (catégories)
  ['c_sea_pull', [DA, GO, "selectSeance('s2');window.scrollTo(0,0)"], { full: true }],
  ['c_sea_others', [DA, GO, "selectSeance('sb');document.getElementById('sgridMini').scrollIntoView({block:'start'})"]],
  // échauffement + bonus dépliés (PUSH)
  ['c_sea_warm', [DA, GO, "toggleWarmup('s1');toggleBonus('s1');document.getElementById('wubtn-s1').scrollIntoView({block:'start'});window.scrollBy(0,-80)"]],
  // exo ouvert : carte encadrée + fiche (image, pas-à-pas, meilleure perf, consigne, à faire / à éviter)
  ['c_sea_exo', [DA, GO, OPEN_EXO, WAIT(2600), "document.getElementById('rval-dev_incline').closest('.ex').scrollIntoView({block:'start'});window.scrollBy(0,-70)"], { full: true }],
];
