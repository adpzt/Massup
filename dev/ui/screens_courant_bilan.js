// (16/12) DA « Courant » · Bilan fidèle à la maquette v6.html : états de la page et feuilles ouvertes depuis elle.
// Mêmes actions que les écrans a_ (screens.js), bascule Courant posée avant.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const SC = s => "window.scrollTo(0,document.querySelector('" + s + "').getBoundingClientRect().top+window.scrollY-120)";
const MEAS = "DB.bodyMeas={'2026-10-03':{bras:34.5,poitrine:96,taille:79,cuisse:55.5,at:1}}";
// Semaine de Melati en cache local (aucun réseau), puis rechargement : la carte se lit au démarrage
const MELA = "(function(){var m=rankMonday(todayStr()),P={goal:3,_updated:new Date().toISOString(),days:{},msg:{id:'1',text:'Bonne séance mon amour, donne tout ce soir',at:new Date().toISOString()}};var S=[{s:[{t:'legs',n:'Legs',dur:50}],crea:1,mobi:[{n:'Matin'}]},{salsa:1,crea:1},{s:[{t:'push',n:'Push'}]}];S.forEach(function(x,i){P.days[rankAddDays(m,-7+i)]=x;if(rankAddDays(m,i)<=todayStr())P.days[rankAddDays(m,i)]=x;});localStorage.setItem('adrien_partner_cache',JSON.stringify(P));localStorage.setItem('massup_da','courant');localStorage.setItem('massup_nightAsk',todayStr());setTimeout(function(){location.reload()},10);})()";
module.exports = [
  ['c_bilan_15j', [DA, "BILAN.tab('15j')", SC('#bilanPage .cb-seg')]],
  ['c_bilan_nodata', ["localStorage.setItem('massup_nightAsk',todayStr())", DA, "DB.sleepLog={};DB.bodyWeight=[];BILAN.render()"], { full: true }],
  ['c_bilan_read', [DA, SC('#bilanPage .cb-chart'), "(function(){var b=document.querySelector('#bilanPage .bl-chart__hit'),r=b.getBoundingClientRect();BILAN.pick({clientX:r.left+r.width*0.6},b);})()"]],
  ['c_bilan_notes', [DA, "BILAN.toggle('notes')", 'window.scrollTo(0,document.body.scrollHeight)']],
  ['c_bilan_notes_all', [DA, "BILAN.toggle('notes');BILAN.toggle('allw')", SC('#blNotes')]],
  ['c_bilan_mel', [DA, "BILAN.toggle('mel')", SC('#bilanPartner')]],
  ['c_bilan_mel_sem', [MELA, 'new Promise(r=>setTimeout(r,1500))', "BILAN.toggle('mel')", SC('#bilanPartner')]],
  ['c_bilan_pesee', [DA, "BILAN.sheet('pesee')"]],
  ['c_bilan_mensu', [DA, MEAS + ";BILAN.sheet('mensu');BILAN.step('bras',0.5)"]],
  ['c_bilan_nuit', [DA, "BILAN.sheet('nuit')"]],
  ['c_bilan_crea', [DA, "DB.profile=DB.profile||{};DB.profile.creaStart={date:rankAddDays(todayStr(),-50),pct:60};for(var i=50;i>=0;i--)if(i%3)ensureNutriDay(rankAddDays(todayStr(),-i)).crea=i>30?10:5;BILAN.sheet('crea')"], { scroll: '.bl-sheet' }],
  ['c_bilan_poids', [DA, MEAS + ";BILAN.go('poids')"], { scroll: '#blScreen' }],
  ['c_bilan_nuit_page', [DA, 'SLEEP.open()', "document.querySelectorAll('#sleepOverlay details').forEach(function(d){d.open=true});var t=document.querySelector('#sleepOverlay .slp-times');if(t)t.scrollIntoView({block:'center'})"]],
];
