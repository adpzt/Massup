// (16/12) Premium · groupe Soin : skincare matin / soir, Curaspot à acheter puis démarré, taie, et les feuilles d'étapes
const DA = "localStorage.setItem('massup_da','courant');applyDA();DB.profile=DB.profile||{};DB.profile.suppl={colla:'2026-12-14'};";
// N(n, m) : gels démarrés il y a n jours, tous les soirs et matins cochés depuis ; m = 1 : soir et matin du jour cochés aussi
const N = (n, m) => "(function(){var t=todayStr(),p=rankAddDays(t,-" + n + ");Object.assign(DB.profile.suppl,{gels:p,gelsD:1,hydra:p,spf:p});for(var i=0;i<" + (n + (m ? 1 : 0)) + ";i++){var e=ensureNutriDay(rankAddDays(p,i));e.skinS=e.skinM=true;}})();";
const OPEN = "BILAN._state.obj=true;BILAN.render();";
const SC = "(function(){var g=[].slice.call(document.querySelectorAll('#bilanPage .bl-grp')).find(function(x){return /Soin/.test(x.textContent);});if(g)window.scrollTo(0,g.getBoundingClientRect().top+window.scrollY-160);})()";
// 17/12 : chiffres touchés aujourd'hui (bleu = 1, violet = 2 et plus), à côté de chiffres non touchés et atteints
const MEMO = "var m=rankMonday(todayStr());nutWeekFill('maison',m,3);nutWeekFill('zinc',m,2);nutWeekFill('vitd',m,6);nutWeekFill('dents',m,4);DB.profile.suppl={colla:'2026-12-14',lait:'2026-12-14'};ensureNutriDay(creaNowDay()).crea=5;['zinc','vitd','kiwi','dents','dents','maison','maison'].forEach(nutTapWeek);";
const JOURS = "DB.objDay={};DB.profile.suppl={colla:'2026-12-14',lait:'2026-12-14'};(function(){var t=todayStr(),m=rankMonday(t);nutWeekFill('dents',m,1);nutWeekFill('maison',m,1);for(var d=m;d<=t;d=rankAddDays(d,1)){if(d===rankAddDays(m,2))continue;objDayStep('dents',d,1);if(d<rankAddDays(m,4))objDayStep('dents',d,1);objDayStep('maison',d,1);objDayStep('kiwi',d,1);}})();";
const TOP = "(function(){var g=document.querySelector('#blObj');if(g)window.scrollTo(0,g.getBoundingClientRect().top+window.scrollY-110);})()";
// 24/12 : jeudi 0 h 45 = encore mercredi — tout ce qui a été noté mercredi (skincare du matin comprise) reste bleu
const NUIT = "(function(){var R=Date,o=new R(2026,11,24,0,45).getTime()-R.now();window.Date=class extends R{constructor(...a){if(a.length)super(...a);else super(R.now()+o);}static now(){return R.now()+o;}};})();DB.objDay={};DB.nutrition={};DB.profile.suppl={colla:'2026-12-14',lait:'2026-12-14',gels:'2026-12-17',gelsD:1};['2026-12-21','2026-12-22','2026-12-23'].forEach(function(d){ensureNutriDay(d).skinM=true;});['zinc','kiwi','dents'].forEach(function(k){nutTapWeek(k);});if(objDayN('skinM')!==1||objDayAt('zinc','2026-12-23')!==1)throw new Error('ECHEC journée jusqu’à 5 h');";
module.exports = [
  ['c_obj_nuit', [DA + NUIT + OPEN, SC]],
  ['c_obj_nuit_jours', [DA + NUIT + OPEN, "BILAN.sheet('skinM')"], { scroll: '.bl-sheet' }],
  ['c_obj_jour', [DA + MEMO + OPEN, TOP], { full: true }],
  ['a_obj_jour', [MEMO.replace("DB.profile.suppl=", "DB.profile=DB.profile||{};DB.profile.suppl=") + OPEN, TOP]],
  // 20/12 : feuille « jour par jour » d'un objectif (toucher son nom) — 2 brossages certains jours, un jour vide, 1 sans jour précis
  ['c_obj_jours', [DA + JOURS + OPEN, "BILAN.sheet('o_dents')"], { scroll: '.bl-sheet' }],
  ['c_obj_jours_kiwi', [DA + JOURS + OPEN, "if(document.documentElement.classList.contains('da-courant')){var b=document.querySelector('#bilanPage .bl-shk__nb');if(!b)throw new Error('ECHEC nom lait/kiwi');b.click();}else BILAN.sheet('o_kiwi')"]],
  ['a_obj_jours', [JOURS.replace("DB.profile.suppl=", "DB.profile=DB.profile||{};DB.profile.suppl=") + OPEN, "BILAN.sheet('o_maison')"], { scroll: '.bl-sheet' }],
  ['c_soin_jours', [DA + N(5) + OPEN, "BILAN.sheet('skinS')"], { scroll: '.bl-sheet' }],
  ['c_soin', [DA + OPEN, SC]],
  ['c_soin_gels', [DA + N(1) + "nutWeekFill('taie',rankMonday(todayStr()),1);" + OPEN, SC]],
  ['c_soin_gels_fait', [DA + N(28, 1) + OPEN, SC]],
  ['c_soin_matin', [DA + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin1', [DA + N(3) + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin3', [DA + N(27) + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin3_off', [DA + N(28) + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin_pause', [DA + N(45) + "ensureNutriDay(todayStr()).skinP=true;" + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_got', [DA + "window.confirm=function(){return true;};" + OPEN + "['gels','hydra','spf'].forEach(BILAN.skinGot);if(!DB.profile.suppl.spf||!gelsState()||/à acheter/.test(document.querySelector('#bilanPage').textContent))throw new Error('ECHEC Je l’ai');", SC]],
  ['c_soin_soir', [DA + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir_on', [DA + N(0) + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir_fait', [DA + N(0) + OPEN, "BILAN.sheet('skinS');BILAN.skinDone('skinS');if(!DB.nutrition[creaNowDay()].skinS||gelsState(rankAddDays(creaNowDay(),1)).soir)throw new Error('ECHEC coche du soir');BILAN.sheet('skinS')"]],
  ['c_soin_soir_off', [DA + N(1) + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir_pause', [DA + N(20) + OPEN, "BILAN.sheet('skinS');BILAN.skinPeel();if(!gelsState().pause)throw new Error('ECHEC pause')"]],
  ['c_soin_soir2', [DA + N(22) + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir6', [DA + N(120) + OPEN, "BILAN.sheet('skinS')"]],
];
