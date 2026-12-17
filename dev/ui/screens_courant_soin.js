// (16/12) Premium · groupe Soin : skincare matin / soir, Curaspot à acheter puis démarré, taie, et les feuilles d'étapes
const DA = "localStorage.setItem('massup_da','courant');applyDA();DB.profile=DB.profile||{};DB.profile.suppl={colla:'2026-12-14'};";
const N = (n, m) => "(function(){var w0=rankMonday(todayStr()),p=rankAddDays(w0,-42);Object.assign(DB.profile.suppl,{gels:p,gelsS:0,gelsM:0,hydra:p,spf:p});for(var i=0;i<7;i++){var w=rankAddDays(p,7*i);nutWeekFill('skinS',w,Math.max(0,Math.min(7," + n + "-7*i)));nutWeekFill('skinM',w,Math.max(0,Math.min(7," + (m || 0) + "-7*i)));}})();";
const OPEN = "BILAN._state.obj=true;BILAN.render();";
const SC = "(function(){var g=[].slice.call(document.querySelectorAll('#bilanPage .bl-grp')).find(function(x){return /Soin/.test(x.textContent);});if(g)window.scrollTo(0,g.getBoundingClientRect().top+window.scrollY-160);})()";
module.exports = [
  ['c_soin', [DA + OPEN, SC]],
  ['c_soin_gels', [DA + N(3) + "nutWeekFill('taie',rankMonday(todayStr()),1);" + OPEN, SC]],
  ['c_soin_matin', [DA + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin1', [DA + N(3) + "delete DB.profile.suppl.spf;" + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin3', [DA + N(30, 30) + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin3_off', [DA + N(30, 31) + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_got', [DA + "window.confirm=function(){return true;};" + OPEN + "['gels','hydra','spf'].forEach(BILAN.skinGot);if(!DB.profile.suppl.spf||!gelsState()||/à acheter/.test(document.querySelector('#bilanPage').textContent))throw new Error('ECHEC Je l’ai');", SC]],
  ['c_soin_soir', [DA + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir_on', [DA + N(2) + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir_off', [DA + N(3) + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir4', [DA + N(44, 40) + OPEN, "BILAN.sheet('skinS')"]],
];
