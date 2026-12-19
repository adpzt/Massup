// (16/12) DA « Courant » · pages de détail du Bilan (Sommeil, Pas, Nutrition) et Note de la semaine.
// Mêmes actions que les écrans a_ correspondants (screens.js), bascule Courant posée avant.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const D2 = "(function(){var x=new Date();x.setDate(x.getDate()-2);INTAKE.open(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'));})()";
module.exports = [
  ['c_sleep', [DA, 'SLEEP.open()'], { scroll: '#sleepOverlay .as-scroll' }],
  ['c_sleep_30', [DA, 'SLEEP.open()', 'SLEEP._range(30)'], { scroll: '#sleepOverlay .as-scroll' }],
  ['c_sleep_prev', [DA, 'SLEEP.open()', 'SLEEP._page(-1)'], { scroll: '#sleepOverlay .as-scroll' }],
  ['c_sleep_sel', [DA, 'SLEEP.open()', "SLEEP._select(SLEEP._night())"], { scroll: '#sleepOverlay .as-scroll' }],
  ['c_sleep_sel30', [DA, 'SLEEP.open()', 'SLEEP._range(30)', "document.querySelectorAll('#sleepBody .dcd-b')[11].click()"], { scroll: '#sleepOverlay .as-scroll' }],
  ['c_sleep_desel', [DA, 'SLEEP.open()', "SLEEP._select(SLEEP._night())", "SLEEP._select(SLEEP._night())"]],
  ['c_sleep_edit', [DA, 'SLEEP.open()', 'SLEEP._dcdEdit()']],
  ['c_steps', [DA, 'STEPS.open()'], { scroll: '#stOverlay .as-scroll' }],
  ['c_steps_month', [DA, 'STEPS.open()', "STEPS._mode('month')"], { scroll: '#stOverlay .as-scroll' }],
  ['c_steps_year', [DA, 'STEPS.open()', "STEPS._mode('year')"]],
  ['c_steps_sel', [DA, 'STEPS.open()', "document.querySelectorAll('#stBody .dcd-b')[0].click()"], { scroll: '#stOverlay .as-scroll' }],
  ['c_steps_sel_month', [DA, 'STEPS.open()', "STEPS._mode('month')", "document.querySelectorAll('#stBody .dcd-b')[7].click()"]],
  ['c_steps_manual', [DA, 'STEPS.open()', 'STEPS._dcdManual()']],
  ['c_intake_page', [DA, 'INTAKE.open()'], { scroll: '#inOverlay' }],
  ['c_intake_month_prot', [DA, 'INTAKE.open()', "INTAKE._mode('month')", "INTAKE._metric('prot')"], { scroll: '#inOverlay' }],
  ['c_intake_year_lip', [DA, 'INTAKE.open()', "INTAKE._mode('year')", "INTAKE._metric('lip')"], { scroll: '#inOverlay' }],
  ['c_intake_day_gen', [DA, D2]],
  ['c_intake_day_prot', [DA, D2, "INTAKE._metric('prot')"]],
  ['c_intake_manual', [DA, 'INTAKE.open()', 'INTAKE.manual()']],
  ['c_intake_manual_repl', [DA, 'INTAKE.open()', "INTAKE.manual(null,'repl')"]],
  ['c_note', [DA, "BILAN.note(rankAddDays(rankMonday(todayStr()),-7))"], { scroll: '#blScreen' }],
  ['c_note_cur', [DA, "BILAN.note(rankMonday(todayStr()))"], { scroll: '#blScreen' }],
];
