// (16/12) DA « Courant » · LiveUp : choix en bandes, Prêt, intro, série, dernière série, saisie, repos, fin d'exo, bilan, duo.
// Chargé par screens.js (dev/ui/screens_courant_*.js). Mêmes états que les écrans a_ (screens.js), bascule Courant posée avant.
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
// Historique Tirage vertical (8 séances à 56 kg) + séance PULL en cours sur cet exo
const HIST = "DB.logs=(DB.logs||[]).concat([1,2,3,4,5,6,7,8].map(function(k){return {id:8800+k,date:'2026-10-0'+k,time:'07:00',sessions:['s2'],live:{exos:[{key:'tirage_vert',w:56,w0:56,n:4,reps:8,rHi:10,unite:'kg',status:'done',main:true,sets:[[56,9,'ok'],[56,8,'dur'],[56,8,'dur'],[56,8,'echec']].map(function(a){return {w:a[0],reps:a[1],feel:a[2]};})}]}};}));";
const PULL = "(function(){var x=asMakeExo('tirage_vert'),y=asMakeExo('dev_incline');x.weight=x.w0=56;y.weight=y.w0=24;AS={createdTs:Date.now(),step:'exo',sel:{sid:'s2',chosen:{},extras:[]},sound:false,startTs:Date.now()-600000,exos:[x,y],cur:0,setIdx:1,phase:'intro',introIdx:0,restEnd:null,restTotal:0,end:{},applied:[],repIdx:0,hype:'',sname:'PULL',sid:'s2',stype:'pull'};asSave();asShowOverlay();})()";
const DUO = "(function(){var L=['tirage_vert','rowing_pb','curl_incline_neutre','curl_marteau','face_pull','pecdeck'].map(function(k){var x=asMakeExo(k);x.weight=x.w0=x.w0||10;return x;});AS={createdTs:Date.now(),step:'exo',sel:{sid:'s2',chosen:{},extras:[]},sound:false,startTs:Date.now()-900000,exos:L,cur:0,setIdx:1,phase:'work',introIdx:0,restEnd:null,restTotal:0,end:{},applied:[],repIdx:0,hype:'',sname:'PULL',sid:'s2',stype:'pull'};asSave();asShowOverlay();asDuoLink(0,5);asToggleSheet(false);";
const REPORT = "(function(){var C=function(id,d,ws,rs,f){return {id:id,date:d,time:'07:00',sessions:['s1'],duration_min:55,live:{note20:16,exos:[{key:'chestpress_v',w:ws[ws.length-1],w0:50,n:4,reps:8,rHi:10,unite:'kg',status:'done',main:true,sets:ws.map(function(w,i){return {w:w,reps:rs[i],feel:f[i]};})},{key:'pecdeck',w:54,w0:54,n:4,reps:10,rHi:12,unite:'kg',status:'done',main:true,sets:[10,10,10,11].map(function(r,i){return {w:54,reps:r,feel:['ok','dur','echec','echec'][i]};})}]}};};DB.logs.push(C(993,'2026-09-29',[55,55,55,55],[10,10,10,8],['ok','echec','dur','dur']),C(994,'2026-10-02',[55,60,60,60],[10,8,8,8],['ok','dur','ok','dur']),C(995,'2026-10-23',[55,55,55,55],[8,8,6,6],['echec','echec','echec','echec']),C(996,todayStr(),[50,50,50,55],[10,10,11,10],['ok','facile','ok','echec']));asViewReport(996);})()";
module.exports = [
  ['c_lv_choix', [DA, 'asOpen()'], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_pret', [DA, 'asOpen()', "asChooseSeance('s2')", "asPickLegsMain('leg_press')", 'AS.fromPrep=true;asToReady()'], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_intro', [DA, HIST + PULL], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_intro_first', [DA, PULL], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_conseils', [DA, HIST + PULL, 'asIntroNav(1)'], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_serie', [DA, HIST + PULL, "AS.exos[0].sets=[{w:56,reps:9,feel:'ok'}];AS.setIdx=2;AS.phase='work';asSave();asRender()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_serie_last', [DA, HIST + PULL, "AS.exos[0].sets=[{w:56,reps:8,feel:'ok'},{w:56,reps:8,feel:'dur'},{w:56,reps:8,feel:'dur'}];AS.setIdx=4;AS.phase='work';asSave();asRender()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_saisie', [DA, HIST + PULL, "AS.phase='work';AS.setIdx=1;asRender();asSetDone();asPendFeel('dur')"], { scroll: '#asOverlay .as-scroll' }],
  // 17/12 : échec violet en fin d'exo, rouge en série 1 ou 2
  ['c_lv_saisie_echec', [DA, HIST + PULL, "AS.exos[0].sets=[{w:56,reps:8,feel:'ok'},{w:56,reps:8,feel:'echec'},{w:56,reps:8,feel:'dur'}];AS.phase='work';AS.setIdx=4;asRender();asSetDone();asPendFeel('echec')"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_saisie_tot', [DA, HIST + PULL, "AS.phase='work';AS.setIdx=2;AS.exos[0].sets=[{w:56,reps:9,feel:'ok'}];asRender();asSetDone();asPendFeel('echec')"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_finexo_tot', [DA, HIST + PULL, "AS.exos[0].sets=[{w:56,reps:9,feel:'ok'},{w:56,reps:8,feel:'echec'},{w:56,reps:8,feel:'echec'},{w:56,reps:8,feel:'echec'}];AS.exos[0].status='done';AS.setIdx=5;AS.phase='exorest';AS.restTotal=120;AS.restEnd=Date.now()+80000;asSave();asRender()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_repos', [DA, HIST + PULL, "AS.exos[0].sets=[{w:56,reps:9,feel:'ok'},{w:56,reps:8,feel:'dur'}];AS.setIdx=3;AS.phase='rest';AS.restTotal=150;AS.restEnd=Date.now()+95000;asSave();asRender()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_finexo', [DA, HIST + PULL, "AS.exos[0].sets=[{w:56,reps:9,feel:'ok'},{w:56,reps:8,feel:'dur'},{w:56,reps:8,feel:'dur'},{w:56,reps:8,feel:'echec'}];AS.exos[0].status='done';AS.setIdx=5;AS.phase='exorest';AS.restTotal=120;AS.restEnd=Date.now()+80000;asSave();asRender()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_bilan', [DA, REPORT], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_duo_work', [DA, DUO + "asSetDone();asPendFeel('dur');asValidateSet();AS.phase='work';asRender();})()"], { scroll: '#asOverlay .as-scroll' }],
  // Écrans du LiveUp sans maquette dédiée : même peau (barre, bouton principal, retour à gauche)
  ['c_lv_setup2', [DA, 'asOpen()', "asChooseSeance('s2')"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_brief', [DA, 'asOpen()', "asChooseSeance('s2')", "asPickLegsMain('leg_press')", 'AS.fromPrep=true;asToReady()', 'asGoReal()'], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_burger', [DA, HIST + PULL, "AS.phase='work';asRender();asToggleSheet(true)"], { scroll: '#asSheetIn' }],
  ['c_lv_suggest', [DA, REPORT, 'asRepGoto(1)'], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_duo_rest', [DA, DUO + "AS.exos[1].sets=[{w:49,reps:10,feel:'ok'}];AS.exos[0].sets=[{w:56,reps:10,feel:'ok'}];AS.cur=1;asSetDone();asPendFeel('dur');asValidateSet();asRender();})()"], { scroll: '#asOverlay .as-scroll' }],
  // 16/12 (retours iPhone d'Adrien) : fourchette, saisie des deux côtés, correction d'une série, noms longs, assistance, fin de bilan
  ['c_lv_fourchette', [DA, PULL, "AS.setIdx=1;AS.phase='work';asSave();asRender()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_saisie_uni', [DA, "(function(){var x=asMakeExo('rowing_uni');x.uni=true;AS={createdTs:Date.now(),step:'exo',sel:{sid:'s2',chosen:{},extras:[]},sound:false,startTs:Date.now()-600000,exos:[x],cur:0,setIdx:2,phase:'work',introIdx:0,restEnd:null,restTotal:0,end:{},sname:'PULL',sid:'s2',stype:'pull'};asShowOverlay();asSetDone();asPendFeel('ok','g');})()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_saisie_corr', [DA, HIST + PULL, "AS.exos[0].sets=[{w:56,reps:9,feel:'ok'}];AS.setIdx=2;AS.phase='rest';AS.restTotal=150;AS.restEnd=Date.now()+95000;asRender();asBack()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_intro_long', [DA, "(function(){var x=asMakeExo('m_triceps'),y=asMakeExo('dev_militaire');AS={createdTs:Date.now(),step:'exo',sel:{sid:'sm',chosen:{},extras:[]},sound:false,startTs:Date.now()-600000,exos:[x,y],cur:0,setIdx:1,phase:'intro',introIdx:0,restEnd:null,restTotal:0,end:{},sname:'ROUTINE MAISON',sid:'sm',stype:'maison'};asShowOverlay();})()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_intro_assist', [DA, "(function(){var x=asMakeExo('traction_assist'),y=asMakeExo('dev_militaire');AS={createdTs:Date.now(),step:'exo',sel:{sid:'s2',chosen:{},extras:[]},sound:false,startTs:Date.now()-600000,exos:[x,y],cur:0,setIdx:1,phase:'intro',introIdx:0,restEnd:null,restTotal:0,end:{},sname:'PULL',sid:'s2',stype:'pull'};asShowOverlay();})()"], { scroll: '#asOverlay .as-scroll' }],
  ['c_lv_bilan_fin', [DA, REPORT, 'asRepGoto(3)'], { scroll: '#asOverlay .as-scroll' }],
];
