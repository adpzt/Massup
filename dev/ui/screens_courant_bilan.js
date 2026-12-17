// (16/12) DA « Courant » · Bilan fidèle à la maquette v6.html : états de la page et feuilles ouvertes depuis elle.
// Mêmes actions que les écrans a_ (screens.js), bascule Courant posée avant.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const SC = s => "window.scrollTo(0,document.querySelector('" + s + "').getBoundingClientRect().top+window.scrollY-120)";
const MEAS = "DB.bodyMeas={'2026-10-03':{bras:34.5,poitrine:96,taille:79,cuisse:55.5,at:1}}";
const MEAS2 = "DB.bodyMeas={'2026-10-03':{bras:34.5,poitrine:96,taille:79,cuisse:55.5,at:1},'2026-11-02':{bras:35.2,poitrine:107.5,taille:79.5,cuisse:55,at:2}}";
const LONG = "DB.bodyWeight=[];for(var i=200;i>=0;i--){if(i>30&&i%4)continue;DB.bodyWeight.push({date:rankAddDays(todayStr(),-i),weight_kg:+(68+(200-i)*0.038+Math.sin(i*1.7)*0.45).toFixed(1),note:''});}";
// Semaine de Melati en cache local (aucun réseau), puis rechargement : la carte se lit au démarrage
const MELA = "(function(){var m=rankMonday(todayStr()),P={goal:3,_updated:new Date().toISOString(),days:{},msg:{id:'1',text:'Bonne séance mon amour, donne tout ce soir',at:new Date().toISOString()}};var S=[{s:[{t:'legs',n:'Legs',dur:50}],crea:1,mobi:[{n:'Matin'}]},{salsa:1,crea:1},{s:[{t:'push',n:'Push'}]}];S.forEach(function(x,i){P.days[rankAddDays(m,-7+i)]=x;if(rankAddDays(m,i)<=todayStr())P.days[rankAddDays(m,i)]=x;});localStorage.setItem('adrien_partner_cache',JSON.stringify(P));localStorage.setItem('massup_da','courant');localStorage.setItem('massup_nightAsk',todayStr());setTimeout(function(){location.reload()},10);})()";
module.exports = [
  // ↻ fait aujourd'hui, Santé répond 0 kcal : la carte le dit avec l'heure
  ['c_bilan_nut_vide', [DA, "INTAKE.seenAt=function(){return new Date(2026,11,16,11,5).getTime();};(function(){var d0=INTAKE.day,v0=INTAKE.val,t=todayStr();INTAKE.day=function(d){return d===t?{}:d0(d);};INTAKE.val=function(d,k){return d===t?null:v0(d,k);};})();BILAN.tab('today')", SC('#bilanPage .cb-seg')]],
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
  // (17/12) « Ton cap de la semaine » (cap.js) : chaque page figée, chiffres posés
  ...[['17', '2026-12-17', 7], ['21', '2026-12-21', 7], ['04', '2027-01-04', 8]].flatMap(([n, k, m]) => Array.from({ length: m }, (_, i) => ['c_cap_' + n + '_' + i, [DA, `CAP.open('${k}');CAP._show(Math.min(${i},CAP._n()-1));new Promise(r=>setTimeout(r,2300))`]])),
  ['c_bilan_crea', [DA, "DB.profile=DB.profile||{};DB.profile.creaStart={date:rankAddDays(todayStr(),-50),pct:60};for(var i=50;i>=0;i--)if(i%3)ensureNutriDay(rankAddDays(todayStr(),-i)).crea=i>30?10:5;BILAN.sheet('crea')"], { scroll: '.bl-sheet' }],
  ['c_bilan_poids', [DA, MEAS + ";BILAN.go('poids')"], { scroll: '#blScreen' }],
  // Page Poids : tout déplié (historique, confirmations), point touché, longue saison, préparation de la sèche, une seule ou aucune pesée
  ['c_poids_open', [DA, MEAS2 + ";BILAN.go('poids')", "['fPes','pall','fMes','mOpen','fSai'].forEach(function(k){BILAN.toggle(k)});BILAN.conf(DB.bodyWeight[DB.bodyWeight.length-2].date);BILAN.mconf('2026-10-03')"], { scroll: '#blScreen' }],
  ['c_poids_read', [DA, "BILAN.go('poids')", "(function(){var b=document.querySelector('#blScreen .bl-chart__hit'),r=b.getBoundingClientRect();BILAN.pick({clientX:r.left+r.width*0.6},b);})()"]],
  ['c_poids_saison', [DA, LONG + "BILAN.go('poids')", "BILAN.per('all')"]],
  ['c_poids_seche', ["localStorage.setItem('massup_seche_preview','1')", DA, LONG + "BILAN.go('poids')", "BILAN.per('6m')"], { scroll: '#blScreen' }],
  ['c_poids_une', [DA, "DB.bodyWeight=DB.bodyWeight.slice(-1);BILAN.go('poids')"]],
  ['c_poids_vide', [DA, "DB.bodyWeight=[];DB.bodyMeas={};BILAN.go('poids')"]],
  ['c_bilan_nuit_page', [DA, 'SLEEP.open()', "document.querySelectorAll('#sleepOverlay details').forEach(function(d){d.open=true});var t=document.querySelector('#sleepOverlay .slp-times');if(t)t.scrollIntoView({block:'center'})"]],
];
