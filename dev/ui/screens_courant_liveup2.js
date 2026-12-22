// (16/12) DA « Courant » · LiveUp, écrans secondaires : composer, à la carte, autre sport, brief, échauffement, routine maison,
// liste des exos (burger), ajout, questions de fin, conseils, notes / classements / prochaine fois, bulle réduite.
// Chargé par screens.js : reçoit les écrans a_ et rejoue LEURS actions, bascule Courant posée avant.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
module.exports = function (A) {
  const S = { scroll: '#asOverlay .as-scroll' }, SH = { scroll: '#asSheetIn' }, out = [];
  const get = n => A.find(x => x[0] === n);
  const re = (n, as, extra, opt) => { const b = get(n); if (b) out.push(['c_lv2_' + as, [DA].concat(b[1], extra || []), opt || b[2]]); else console.warn('screens_courant_liveup2 : écran absent ' + n); };
  // 1. Composer la séance
  re('a_setup_free', 'setup_free'); re('a_setup_nomaison', 'setup_push'); re('a_setup_runday', 'setup_runday');
  out.push(['c_lv2_setup_pull', [DA, 'asOpen()', "asChooseSeance('s2')", "asPickLegsMain('leg_press')", "asToggleExo('rowing_uni',document.querySelector('.dac-cmp [data-k=rowing_uni]'))"], S]);
  out.push(['c_lv2_setup_open', [DA, 'asOpen()', "asChooseSeance('s2')", "asPickLegsMain('leg_press');if(typeof dacFold==='function'){dacFold('note');dacFold('vol');dacFold('more');}", "document.querySelector('#asOverlay .as-scroll').scrollTop=9999"], {}]);
  out.push(['c_lv2_setup_legs', [DA, 'asOpen()', "asChooseSeance('s3')"], S]);
  // jambes ET abdos à choisir (la règle abdos ne commence que le 15/02/2027 : date avancée pour la capture)
  out.push(['c_lv2_setup_due', [DA, "ABDO_REQ_START='2026-01-01';asPrevSessionHas=function(){return {legs:false,abdo:false};};asOpen();asChooseSeance('s1')"], S]);
  re('a_maison_setup', 'maison_setup');
  // 2. À la carte, autre sport
  re('a_liveup_carte', 'carte');
  ['pick', 'where', 'warm', 'run', 'done', 'other'].forEach(n => re('a_sport_' + n, 'sport_' + n, null, { scroll: '#spOverlay .as-scroll' }));
  out.push(['c_lv2_sport_autre', [DA, 'SPORT.open()', "SPORT.pickOther('autre')"], { scroll: '#spOverlay .as-scroll' }]);
  // 3. Brief, échauffement, routine maison
  re('a_brief', 'brief'); re('a_brief', 'warmup', ['asBriefDone()'], S);
  out.push(['c_lv2_warmup_chrono', [DA].concat(get('a_brief')[1], ['asBriefDone()', "asStretchStart(300,'')"]), S]);
  re('a_maison_exo', 'maison_exo'); re('a_maison_report', 'maison_report');
  // 4. Liste des exos
  re('a_burger', 'burger'); re('a_burger_cardio', 'burger_cardio');
  out.push(['c_lv2_burger_add', [DA].concat(get('a_burger')[1], ['asSheetShowAdd(true)']), SH]);
  out.push(['c_lv2_burger_menu', [DA].concat(get('a_burger')[1], ["_asShMenu=null;asShMenu(AS.exos.length-1)"]), SH]);
  // 5. Questions de fin, bilan (slides 2 et suivantes), conseils
  re('a_pain_end', 'pain_end');
  const END = "(function(){var L=['tirage_vert','rowing_pb','curl_marteau','face_pull','leg_press'].map(function(k){var x=asMakeExo(k);x.weight=x.w0=x.w0||10;x.sets=[1,2,3,4].slice(0,x.n).map(function(){return {w:x.weight,reps:x.reps,feel:'ok'};});x.status='done';return x;});AS={createdTs:Date.now(),step:'end',sel:{sid:'s2',chosen:{},extras:[]},sound:false,startTs:Date.now()-3600000,exos:L,cur:4,setIdx:1,phase:'intro',introIdx:0,restEnd:null,restTotal:0,end:{},applied:[],repIdx:0,hype:'',sname:'PULL',sid:'s2',stype:'pull'};asSave();asShowOverlay();})()";
  out.push(['c_lv2_end', [DA, END], S]);
  out.push(['c_lv2_end_ok', [DA, END, "asEndSet('energy',4);asEndSet('feeling',3);asPainAny(false);asEndCtx('temps')"], S]);
  // 20/12 : Non · Courbature · Oui ; la course de la séance (mollet, courbature) pré-remplit la réponse
  out.push(['c_lv2_end_courb', [DA, END, "var c=asMakeExo('cardio_liss',true);c.status='done';c.sets=[{reps:12}];c.cardio={type:'course',segs:[{k:'r',min:12,kmh:8,inc:5}],pain:'mollet',painK:'courb',res:{min:12,km:1.25}};AS.exos.push(c);AS.end.painAny=null;asEndSet('energy',3);asEndSet('feeling',5)"], S]);
  out.push(['c_lv2_end_courb_ou', [DA, END, "asEndSet('energy',3);asEndSet('feeling',5);asPainSore();asSoreZ('quadri');asSoreZ('mollet')"], S]);
  out.push(['c_lv2_end_bless', [DA, END, "var c=asMakeExo('cardio_liss',true);c.status='done';c.sets=[{reps:12}];c.cardio={type:'course',segs:[{k:'r',min:12,kmh:8,inc:5}],pain:'genou',painK:'bless',res:{min:12,km:1.25}};AS.exos.push(c);AS.end.painAny=null;asEndSet('energy',3)"], S]);
  re('a_report_notes', 'report_notes'); re('a_fs_notes', 'fs_notes'); re('a_fs_notes_open', 'fs_notes_open'); re('a_fs_sugg', 'fs_sugg'); re('a_report_rec', 'report_rec');
  re('a_fs_intro', 'conseils', ['asIntroGoto(1)'], S); re('a_fs_intro', 'eviter', ['asIntroGoto(2)'], S);
  re('a_weight_hist', 'weight_hist');
  // 6. Bulle réduite
  re('a_fs_work', 'bulle', ['asMinimize()'], {});
  out.push(['c_lv2_bulle_repos', [DA].concat(get('a_fs_work')[1], ["AS.phase='rest';AS.restTotal=150;AS.restEnd=Date.now()+95000;asMinimize()"]), {}]);
  return out;
};
