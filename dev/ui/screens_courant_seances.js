// (16/12) DA « Courant » — zone Séances + fiche d'exo (courant-seances.css). Chargé par screens.js (préfixe c_).
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const GO = "switchView('seances',document.querySelectorAll('.bni')[1])";
const WAIT = (ms) => `new Promise(function(r){ setTimeout(r,${ms}); })`;
// Ouvre « Développé Incliné Haltères » (PUSH) avec 12 reps visées, comme a_exo_reps
const OPEN_EXO = "selectSeance('s1');setRepGoal('dev_incline',12);var b=[].filter.call(document.querySelectorAll('.exbtn'),function(x){return /Développé Incliné Haltères/.test(x.textContent);})[0];b.click();var w=document.getElementById('rval-dev_incline');if(!w||w.value!=='12')throw new Error('reps absentes');";
module.exports = [
  // page Séances à l'arrivée : aucune séance ouverte ; PUSH ouvert : trait de couleur jusqu'au panneau
  ['c_sea_page', [DA, GO], { full: true }],
  ['c_sea_push', [DA, GO, "document.querySelector('.sc[data-id=s1]').click()"], { full: true }],
  ['c_sea_toggle', [DA, GO, `(function(){ var n=function(){ return document.querySelectorAll('.sc.active,#panels .panel.active').length; }, t=function(id){ document.querySelector('.sc[data-id='+id+']').click(); };
    var ck=function(l,k){ if(n()!==k) throw new Error('ECHEC séance '+l+' : '+n()+' au lieu de '+k); };
    ck('arrivée',0); t('s1'); ck('1er appui',2); t('s1'); ck('2e appui',0); t('s1'); t('s2'); ck('autre séance',2); buildSeances(); ck('page reconstruite',2);
    if(!document.getElementById('panel-s2').classList.contains('active')) throw new Error('ECHEC PULL perdu');
    switchView('sante',document.querySelectorAll('.bni')[0]); switchView('seances',document.querySelectorAll('.bni')[1]); ck('retour',0); t('s3'); ck('Legs',2); })()`], { full: true }],
  // PULL choisi : trait à droite ; Others choisi : panneau sous la 2e rangée (catégories)
  ['c_sea_pull', [DA, GO, "selectSeance('s2');window.scrollTo(0,0)"], { full: true }],
  ['c_sea_others', [DA, GO, "selectSeance('sb');document.getElementById('sgridMini').scrollIntoView({block:'start'})"]],
  // échauffement + bonus dépliés (PUSH)
  ['c_sea_warm', [DA, GO, "selectSeance('s1');toggleWarmup('s1');toggleBonus('s1');document.getElementById('wubtn-s1').scrollIntoView({block:'start'});window.scrollBy(0,-80)"]],
  // échauffement : replié à chaque arrivée (onglet quitté, séance changée, LiveUp ouvert), un appui ouvre, un appui (titre ou liste) referme
  ['c_sea_warm_fold', [DA, GO, `(async function(){
    var W=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); }, op=function(){ return document.querySelectorAll('#panels .warmup-body.open,#panels .warmup-btn.open').length; };
    var ck=function(l,n){ if(op()!==n) throw new Error('ECHEC échauffement '+l+' : '+op()+' ouvert(s), attendu '+n); }, btn=document.getElementById('wubtn-s1'); selectSeance('s1');
    ck('arrivée',0); btn.click(); ck('1er appui',2); btn.click(); ck('2e appui',0);
    btn.click(); document.querySelector('#wubody-s1 .ws-title').click(); ck('appui sur la liste',0);
    btn.click(); switchView('progression',document.querySelectorAll('.bni')[2]); switchView('seances',document.querySelectorAll('.bni')[1]); ck('retour onglet',0);
    btn.click(); selectSeance('s2'); selectSeance('s1'); ck('autre séance',0);
    btn.click(); asOpen(); await W(400); ck('LiveUp ouvert',0); (document.getElementById('asOverlay')||{classList:{remove:function(){}}}).classList.remove('open'); document.body.style.overflow='';
  })()`]],
  // pas-à-pas : valeur + unité centrées au demi-pixel entre − et +, après +, −, saisie et grosses charges
  ['c_sea_center', [DA, GO, `(function(){ selectSeance('s1'); toggleEx('s1',DATA[0].exos.findIndex(function(e){ return e.key==='chestpress_v'; }));
    var ck=function(l){ document.querySelectorAll('.ex.open .wst').forEach(function(w){ var r=function(q){ return w.querySelector(q).getBoundingClientRect(); }, v=r('.wst-v'), a=v.left-r('.minus').right, b=r('.plus').left-v.right;
      if(Math.abs(a-b)>.5||a<4) throw new Error('ECHEC centrage '+l+' : '+a.toFixed(1)+' / '+b.toFixed(1)); }); };
    ck('départ'); var i=document.getElementById('wval-chestpress_v'); i.value='112.5'; i.dispatchEvent(new Event('input',{bubbles:true})); ck('saisie'); setWeightDirect(i,'chestpress_v','s1',0,'kg'); ck('validée');
    changeRepGoal('chestpress_v',1); ck('reps +'); changeWeight('chestpress_v',-105,'s1',0,'kg'); ck('charge −'); changeWeight('chestpress_v',105,'s1',0,'kg'); ck('charge +'); i.closest('.ex').scrollIntoView({block:'start'}); window.scrollBy(0,-70); })()`, WAIT(2600)]],
  // consignes longues + gêne + avancée des séries presque pleine (orange)
  ['c_sea_long', [DA, GO, `(function(){ var k='dev_militaire', w=getCurrentWeight(k); DB.logs=(DB.logs||[]).concat([1,2,3,4,5,6,7,8,9,10].map(function(n){ return {id:8700+n,date:'2026-11-'+(10+n),time:'07:00',sessions:['s1'],live:{exos:[{key:k,w:w,w0:w,n:4,reps:8,rHi:10,unite:'kg/côté',status:'done',main:true,sets:[8,8,8,8].map(function(r,i){ return {w:w,reps:r,feel:['facile','ok','dur','echec'][i]}; })}]}}; }));
    selectSeance('s1'); toggleBonus('s1'); var i=DATA[0].exos.findIndex(function(e){ return e.key===k; }); toggleEx('s1',i); document.getElementById('ex-s1-'+i).scrollIntoView({block:'start'}); window.scrollBy(0,-70); })()`], { full: true }],
  // Others : exo au poids du corps (un seul pas-à-pas), puis bas d'une fiche longue
  ['c_sea_corps', [DA, GO, `selectSeance('sb'); (function(){ var i=DATA.find(function(s){ return s.id==='sb'; }).exos.findIndex(function(e){ return e.key==='releve_chaise'; }); toggleEx('sb',i); document.getElementById('ex-sb-'+i).scrollIntoView({block:'start'}); window.scrollBy(0,-70); })()`], { full: true }],
  // exo ouvert : fiche à plat (image, pas-à-pas, meilleure perf, consigne, à faire / à éviter)
  ['c_sea_exo', [DA, GO, OPEN_EXO, WAIT(2600), "document.getElementById('rval-dev_incline').closest('.ex').scrollIntoView({block:'start'});window.scrollBy(0,-70)"], { full: true }],
];
