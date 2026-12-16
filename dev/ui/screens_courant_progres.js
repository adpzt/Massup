// (16/12) DA « Courant » · zone Progrès (page Progression + jour touché du calendrier). Chargé par screens.js.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const PROG = "switchView('progression',document.querySelectorAll('.bni')[2])";
const D = "function _d(n){var x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');}";
// jour avec une séance LiveUp (la plus récente), jour prévu à venir, jour de repos passé
const DONE = "(function(){var l=(DB.logs||[]).filter(function(l){return l.live&&(l.live.exos||[]).length;}).sort(function(a,b){return b.date.localeCompare(a.date);})[0];showDayModal(l.date);})()";
const PLAN = "(function(){" + D + "for(var i=1;i<21;i++){var d=_d(i);if(planOn(d)&&!DB.logs.some(function(l){return l.date===d;})){showDayModal(d);return;}}showDayModal(_d(2));})()";
const REST = "(function(){" + D + "for(var i=1;i<40;i++){var d=_d(-i);if(!DB.logs.some(function(l){return l.date===d;})&&!rankInPause(d)){window._restDay=d;showDayModal(d);return;}}})()";
// Cas réels (r2) : séance arrêtée après 1 exo, deux activités, cardio seul, nom d'exo long, ressenti manquant
const CAS = "(function(){" + D + `window._d=_d;[-1,-2,-3,-4].forEach(function(n){DB.logs=DB.logs.filter(function(l){return l.date!==_d(n);});});
var S=function(r){return r.map(function(x,i){return {reps:x,feel:['ok','dur','dur','echec'][i]};});}, K=function(id){return DATA.find(function(s){return s.id===id;}).exos.filter(function(e){return !e.hidden&&!e.bonus;}).map(function(e){return e.key;});};
var E=function(k,w,r){return {key:k,w:w,w0:w,n:4,reps:10,unite:findExoIndex(k).exo.unite||'kg',status:r.length?'done':'skipped',main:true,sets:S(r)};};
var C={key:'cardio_liss',w:20,n:1,reps:20,unite:'min',status:'done',main:false,extra:true,sets:[{reps:20}],cardio:{type:'marche',segs:[{min:20,kmh:6.5,inc:5}],hr:132}};
DB.logs.push({id:9001,date:_d(-1),time:'18:00',sessions:['s1'],duration_min:72,comment:'',live:{note20:17.5,exos:K('s1').map(function(k){return E(k,42,[10,10,9,8]);})}},
{id:9002,date:_d(-2),time:'18:00',sessions:['s1'],duration_min:14,comment:'',live:{note20:4,exos:K('s1').map(function(k,i){return E(k,50,i?[]:[10,10,8]);})}},
{id:9003,date:_d(-3),time:'18:00',sessions:['s2'],duration_min:65,comment:'Bonne énergie',live:{note20:15,exos:K('s2').map(function(k){return E(k,52.5,[12,11,10,9]);}).concat([C])}},
{id:9004,date:_d(-3),time:'20:00',sessions:['autre:Course'],sport:'course',duration_min:24,cardio:true,run:{km:3.4,sec:1440,hr:151,kcal:260}},
{id:9005,date:_d(-4),time:'12:00',sessions:['exo:cardio_liss'],duration_min:22,live:{exos:[C]}});
DB.weights.tirage_vert=[[130,44],[90,48],[40,52],[6,56]].map(function(x){return {date:_d(-x[0]),val:x[1]};});
DB.rank.pauses=[{type:'vacances',start:_d(-60),end:_d(-55)},{type:'blessure',start:_d(8),end:_d(12)}];})()`;
const W = "document.getElementById('chartSelect').value='tirage_vert';renderWeightChart()";
const REM = "DB.reminders.enabled=true;SET_GEL.open=true;openSettings()";
const END = "document.querySelector('#settingsModal .modal').scrollTop=";
module.exports = [
  ['c_progres_page', [DA, CAS, PROG, W], { full: true }],
  ['c_progres_30j', [DA, CAS, PROG, W, "mvSetRange('month');mvNav(-1)"], { full: true }],
  ['c_progres_jour_seance', [DA, CAS, PROG, "showDayModal(_d(-1))"]],
  ['c_progres_jour_anciens', [DA, PROG, DONE]],
  ['c_progres_jour_deroule', [DA, CAS, PROG, "showDayModal(_d(-2))", 'dacDayDer()']],
  ['c_progres_jour_arretee', [DA, CAS, PROG, "showDayModal(_d(-2))"]],
  ['c_progres_jour_deux', [DA, CAS, PROG, "showDayModal(_d(-3))"]],
  ['c_progres_jour_course', [DA, CAS, PROG, "showDayModal(_d(-3))", "dacDayPick(1)"]],
  ['c_progres_jour_cardio', [DA, CAS, PROG, "showDayModal(_d(-4))"]],
  ['c_progres_jour_suppr', [DA, CAS, PROG, "showDayModal(_d(-2))", 'dacDayAskDel(true)']],
  ['c_progres_jour_gele', [DA, CAS, PROG, "showDayModal(_d(9))"]],
  ['c_progres_jour_prevu', [DA, PROG, PLAN]],
  ['c_progres_jour_repos', [DA, PROG, REST]],
  ['c_settings_rappels', [DA, CAS, PROG, REM, END + '620']],
  ['c_settings_bas', [DA, CAS, PROG, REM, END + '9999']],
];
