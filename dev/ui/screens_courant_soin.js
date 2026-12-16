// (16/12) Premium · groupe Soin : skincare matin / soir, Curaspot à acheter puis démarré, taie, et les feuilles d'étapes
const DA = "localStorage.setItem('massup_da','courant');applyDA();DB.profile=DB.profile||{};DB.profile.suppl={colla:'2026-12-14'};";
const N = n => "(function(){var m=rankMonday(todayStr()),p=rankAddDays(m,-14);DB.profile.suppl.cura=p;DB.profile.suppl.curaB=0;[p,rankAddDays(p,7),m].forEach(function(w,i){nutWeekFill('skinS',w,Math.max(0,Math.min(7," + n + "-7*i)));});})();";
const OPEN = "BILAN._state.obj=true;BILAN.render();";
const SC = "(function(){var g=[].slice.call(document.querySelectorAll('#bilanPage .bl-grp')).find(function(x){return /Soin/.test(x.textContent);});if(g)window.scrollTo(0,g.getBoundingClientRect().top+window.scrollY-160);})()";
module.exports = [
  ['c_soin', [DA + OPEN, SC]],
  ['c_soin_cura', [DA + N(3) + "nutWeekFill('skinM',rankMonday(todayStr()),3);nutWeekFill('taie',rankMonday(todayStr()),1);" + OPEN, SC]],
  ['c_soin_matin', [DA + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin2', [DA + N(11) + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_matin_spf', [DA + N(3) + "DB.profile.suppl.spf=todayStr();" + OPEN, "BILAN.sheet('skinM')"]],
  ['c_soin_got', [DA + "window.confirm=function(){return true;};" + OPEN + "BILAN.skinGot('cura');BILAN.skinGot('spf');if(!DB.profile.suppl.spf||!curaState()||/à acheter/.test(document.querySelector('#bilanPage').textContent))throw new Error('ECHEC Je l’ai');", SC]],
  ['c_soin_soir', [DA + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir_on', [DA + N(2) + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir_off', [DA + N(3) + OPEN, "BILAN.sheet('skinS')"]],
  ['c_soin_soir2', [DA + N(11) + OPEN, "BILAN.sheet('skinS')"]],
];
