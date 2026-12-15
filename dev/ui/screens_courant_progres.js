// (16/12) DA « Courant » · zone Progrès (page Progression + jour touché du calendrier). Chargé par screens.js.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const PROG = "switchView('progression',document.querySelectorAll('.bni')[2])";
const D = "function _d(n){var x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');}";
// jour avec une séance LiveUp (la plus récente), jour prévu à venir, jour de repos passé
const DONE = "(function(){var l=(DB.logs||[]).filter(function(l){return l.live&&(l.live.exos||[]).length;}).sort(function(a,b){return b.date.localeCompare(a.date);})[0];showDayModal(l.date);})()";
const PLAN = "(function(){" + D + "for(var i=1;i<21;i++){var d=_d(i);if(planOn(d)&&!DB.logs.some(function(l){return l.date===d;})){showDayModal(d);return;}}showDayModal(_d(2));})()";
const REST = "(function(){" + D + "for(var i=1;i<40;i++){var d=_d(-i);if(!DB.logs.some(function(l){return l.date===d;})&&!rankInPause(d)){window._restDay=d;showDayModal(d);return;}}})()";
module.exports = [
  ['c_progres_page', [DA, PROG], { full: true }],
  ['c_progres_jour_seance', [DA, PROG, DONE]],
  ['c_progres_jour_deroule', [DA, PROG, DONE, 'dacDayDer()']],
  ['c_progres_jour_prevu', [DA, PROG, PLAN]],
  ['c_progres_jour_repos', [DA, PROG, REST]],
  ['c_progres_jour_gel', [DA, PROG, REST, "DAC_DAY.gel=true;dacShowDay(window._restDay)"]],
];
