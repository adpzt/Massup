// (16/12) Premium · groupe Soin : skincare matin / soir, Curaspot à acheter puis démarré, taie, et les feuilles d'étapes
const DA = "localStorage.setItem('massup_da','courant');applyDA();DB.profile=DB.profile||{};DB.profile.suppl={colla:'2026-12-14'};";
// N(n, m) : gels démarrés il y a n jours, tous les soirs et matins cochés depuis ; m = 1 : soir et matin du jour cochés aussi
const N = (n, m) => "(function(){var t=todayStr(),p=rankAddDays(t,-" + n + ");Object.assign(DB.profile.suppl,{gels:p,gelsD:1,hydra:p,spf:p});for(var i=0;i<" + (n + (m ? 1 : 0)) + ";i++){var e=ensureNutriDay(rankAddDays(p,i));e.skinS=e.skinM=true;}})();";
const OPEN = "BILAN._state.obj=true;BILAN.render();";
const SC = "(function(){var g=[].slice.call(document.querySelectorAll('#bilanPage .bl-grp')).find(function(x){return /Soin/.test(x.textContent);});if(g)window.scrollTo(0,g.getBoundingClientRect().top+window.scrollY-160);})()";
// 17/12 : chiffres touchés aujourd'hui (bleu = 1, violet = 2 et plus), à côté de chiffres non touchés et atteints
const MEMO = "var m=rankMonday(todayStr());nutWeekFill('maison',m,3);nutWeekFill('zinc',m,2);nutWeekFill('vitd',m,6);nutWeekFill('dents',m,4);DB.profile.suppl={colla:'2026-12-14',lait:'2026-12-14'};ensureNutriDay(creaNowDay()).crea=5;['zinc','vitd','kiwi','dents','dents','maison','maison'].forEach(nutTapWeek);";
const TOP = "(function(){var g=document.querySelector('#blObj');if(g)window.scrollTo(0,g.getBoundingClientRect().top+window.scrollY-110);})()";
module.exports = [
  ['c_obj_jour', [DA + MEMO + OPEN, TOP], { full: true }],
  ['a_obj_jour', [MEMO.replace("DB.profile.suppl=", "DB.profile=DB.profile||{};DB.profile.suppl=") + OPEN, TOP]],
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
