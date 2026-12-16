// En clair, Premium n'existe pas : les écrans c_ … [light] montrent Graphite.
// (16/12) Encadré « Ongles » tout en bas du Bilan (Premium et Graphite) + feuille de progression
const DA = "localStorage.setItem('massup_da','courant');applyDA();";
const D = "ONG_FROM=rankAddDays(todayStr(),-30);DB.ongles={};var _n=creaNowDay();";
const HIST = D + "[0,3,0,2,5,0,1,4,null,6,3,8,5,7,9].forEach(function(n,i){if(n!=null)ongSet(rankAddDays(_n,-i),n,n?1+n%3:0);});";
const R = "BILAN.render();";
const BAS = "window.scrollTo(0,document.body.scrollHeight)";
const CHK = "if(ongGet(_n).n!==10||ongGet(_n).i!==3)throw new Error('ECHEC ongles : oui, doigts, intensité');";
const OUI = "BILAN.ong(_n,'oui');for(var i=0;i<12;i++)BILAN.ong(_n,'plus');BILAN.ong(_n,'i3');" + CHK;
const mk = (p, da) => [
  [p + 'ongles', [da + D + R, BAS]],
  [p + 'ongles_non', [da + D + R + "BILAN.ong(_n,'non');", BAS]],
  [p + 'ongles_oui', [da + D + R + "BILAN.ong(_n,'oui');", BAS]],
  [p + 'ongles_oui10', [da + D + R + OUI, BAS]],
  [p + 'ongles_sheet', [da + HIST + R, "BILAN.sheet('ongles')"], { scroll: '.bl-sheet' }],
  [p + 'ongles_sheet_jour', [da + HIST + R, "BILAN.sheet('ongles')", "BILAN.ongDay(rankAddDays(_n,-1))"], { scroll: '.bl-sheet' }],
  [p + 'ongles_sheet_vide', [da + D + R, "BILAN.sheet('ongles')"]],
];
module.exports = mk('c_', DA).concat(mk('a_', ''), [['c_ongles_reglage', [DA, "DB.reminders=null;initReminders();DB.reminders.enabled=true;openSettings();renderReminderSettings()", "(function(){var e=[].slice.call(document.querySelectorAll('#reminderSettings .set-n,#reminderSettings summary')).find(function(x){return /Ongles/.test(x.textContent);});if(!e)throw new Error('ECHEC réglage Ongles');var d=e.closest('details');while(d){d.open=true;d=d.parentElement&&d.parentElement.closest('details');}e.scrollIntoView({block:'center'});})()"]]]);
