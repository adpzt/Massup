// (16/12) DA « Courant » · bilan de la semaine (wr) et bilan du mois (mr), étape par étape.
// Mêmes ouvertures que les écrans a_wr_* (screens.js), bascule Courant posée avant.
const DA = "try{BILAN.render()}catch(e){}";
const LAST = "rankAddDays(rankMonday(todayStr()),-7)", CUR = 'rankMonday(todayStr())';
const S = { scroll: '#wrOverlay .as-scroll' };
const go = i => [DA, `wrOpen(${LAST},true);wrGoto(${i})`];
const PM = "(function(){var x=new Date();x.setDate(1);x.setMonth(x.getMonth()-1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')})()";
// Semaine « pleine » : 5 séances LiveUp notées, records, les 3 types d'erreurs, étirements, créatine (le seed de base n'a pas de LiveUp)
const RICH = `(function(){
  var ws=${LAST}; DB.logs=DB.logs.filter(function(l){return l.date<ws||l.date>rankAddDays(ws,6);});
  var X=function(k,w0,w,n,reps,hi,S){return {key:k,w:w,w0:w0,n:n,reps:reps,rHi:hi,unite:'kg',status:'done',main:true,sets:S.map(function(s){return {w:w,reps:s[0],feel:s[1]};})};};
  var ok=[[10,'ok'],[10,'dur'],[9,'dur'],[9,'echec']], early=[[9,'echec'],[8,'echec'],[7,'echec'],[6,'echec']], soft=[[7,'dur'],[7,'dur'],[6,'dur'],[8,'ok']], hard=[[8,'ok'],[4,'echec'],[4,'echec'],[3,'echec']];
  var L=function(i,k,n,ex){DB.logs.push({id:9000+i,date:rankAddDays(ws,i),time:'07:00',sessions:[k],duration_min:62,live:{note20:n,stretch:i===2,exos:ex}});};
  L(0,'s1',17,[X('chestpress_v',55,57.5,4,8,10,ok),X('dev_incline',24,24,4,8,10,early)]);
  L(1,'s2',15,[X('tirage_vert',56,59,4,8,10,ok),X('rowing_pb',50,50,4,8,10,soft)]);
  L(3,'s3',19,[X('leg_press',120,125,4,8,12,ok),X('hip_thrust',60,60,4,8,12,hard)]);
  L(5,'s1',13,[X('dev_incline',24,24,4,8,10,early),X('pecdeck',54,54,4,10,12,ok)]);
  if(window.__five) L(6,'s2',18,[X('tirage_vert',59,59,4,8,10,ok)]);
  [0,1,1,3,4,4].forEach(function(i){creaAddPrise(rankAddDays(ws,i));}); DB.dz=DB.dz||{}; DB.dz[rankAddDays(ws,4)]={stretch:true};
  if(DB.noteGrav) delete DB.noteGrav[ws];
})()`;
const rich = i => [DA, RICH, `wrOpen(${LAST},true);wrGoto(${i})`];
module.exports = [
  ['c_wr_0', [DA, `wrOpen(${LAST})`], S],            // ouverture
  ['c_wr_0_cur', [DA, `wrOpen(${CUR},true)`], S],    // semaine en cours relue
  ['c_wr_1', go(1), S],                              // séances
  ['c_wr_2', go(2), S],                              // exécution
  ['c_wr_3', go(3), S],                              // muscles
  ['c_wr_4', go(4), S],                              // nutrition + à confirmer
  ['c_wr_5', go(5), S],                              // pas et sommeil
  ['c_wr_6', go(6), S],                              // verdict + leviers
  ['c_wr_6_gel', [DA, `(function(){var ws=${LAST};DB.rank.pauses=(DB.rank.pauses||[]).concat([{start:ws,end:rankAddDays(ws,6),type:'vacances'}]);if(DB.noteGrav)delete DB.noteGrav[ws];wrOpen(ws,true);wrGoto(6);})()`], S],
  ['c_wr_submit', [DA, `WR=null;wrOpen(${CUR},true);WR.maison=8;WR.shaker=6;WR.run=1;wrSubmit()`], S],
  ['c_wr_v3_4', [DA, "wrOpen('2026-10-12',true);wrGoto(4)"], S],  // barème v3 : questionnaire
  ['c_wr_v3_6', [DA, "wrOpen('2026-10-12',true);wrGoto(6)"], S],
  ['c_wr_v2_4', [DA, "wrOpen('2026-09-07',true);wrGoto(4)"], S],  // barème d'avant
  ['c_wr_v2_6', [DA, "wrOpen('2026-09-07',true);wrGoto(6)"], S],
  ['c_wr_r_0', rich(0), S],
  ['c_wr_r_0_gold', [DA, 'window.__five=1;' + RICH, `wrOpen(${LAST},true)`], S],
  ['c_wr_r_1', rich(1), S],
  ['c_wr_r_1_cmp', [DA, 'window.__five=1;' + RICH, `wrOpen(${LAST},true);wrGoto(1)`], S], // plus de séances que la semaine d'avant
  ['c_wr_r_2', rich(2), S],
  ['c_wr_r_3', rich(3), S],
  ['c_wr_r_4', rich(4).concat(`WRC.creaDay(rankAddDays(${LAST},1))`), S],
  ['c_wr_r_6', rich(6), S],
  ['c_wr_r_6_det', rich(6).concat("document.querySelector('.wrc-det').open=true"), S],
  ['c_mr_r_2', [DA, RICH, `mrOpen(${LAST}.slice(0,7),true);mrGoto(2)`], S],
  ['c_mr_r_4', [DA, RICH, `mrOpen(${LAST}.slice(0,7),true);mrGoto(4)`], S],
  ['c_mr_0', [DA, `mrOpen(${PM},true)`], S],
  ['c_mr_1', [DA, `mrOpen(${PM},true)`, 'mrGoto(1)'], S],
  ['c_mr_2', [DA, `mrOpen(${PM},true)`, 'mrGoto(2)'], S],
  ['c_mr_3', [DA, `mrOpen(${PM},true)`, 'mrGoto(3)'], S],
  ['c_mr_4', [DA, `mrOpen(${PM},true)`, 'mrGoto(4)'], S],
  // 26/12 : semaines hors note (la semaine passée et celle en cours)
  ['c_off_verdict', [DA, `NOTE_OFF_WEEKS=[${LAST}];wrOpen(${LAST},true);wrGoto(6)`], S],
  ['c_off_note', [`NOTE_OFF_WEEKS=[${LAST},${CUR}];BILAN.render();BILAN.note(${LAST})`]],
  ['c_off_notes', [`NOTE_OFF_WEEKS=[${LAST},${CUR}];DB.rank.weekly=DB.rank.weekly||{};DB.rank.weekly[${LAST}]={v:3};BILAN._state.notes=true;BILAN.render()`, "window.scrollTo(0,document.querySelector('#blNotes').getBoundingClientRect().top+window.scrollY-250)"]],
  ['c_off_obj', [`NOTE_OFF_WEEKS=[${LAST},${CUR}];BILAN._state.obj=false;BILAN.render()`, "window.scrollTo(0,document.querySelector('#bilanPage .bl-obj').getBoundingClientRect().top+window.scrollY-250)"]],
  // 26/12 : séance préparée « PUSH complet » (carte du jour, puis écran Prêt)
  ['c_prep1226_card', ["window.__td=todayStr;todayStr=function(){return '2026-12-26';};DB.prepared=null;DB.preparedOff=0;if(!DB.logs.length)DB.logs.push({id:1,date:'2026-12-01',sessions:['s1']});pushComplet1226();if(!DB.prepared) throw new Error('ECHEC seed')", 'BILAN.render()', "switchView('seances',document.querySelectorAll('.bni')[1])"]],
  ['c_prep1226', ["todayStr=function(){return '2026-12-26';};DB.prepared=null;DB.preparedOff=0;if(!DB.logs.length)DB.logs.push({id:1,date:'2026-12-01',sessions:['s1']});pushComplet1226()", "asOpen();asLaunchPrepared();var k=AS.exos.map(function(x){return x.key+':'+x.w0+':'+x.n+(x.main===false?'b':'');}).join(',');window.__k=k;if(k.indexOf('chestpress_v:55:3,dev_incline:20:4,pecdeck:49:3,rowing_appui:45:3,elev_lat:8:3,triceps_barre:18:4,abduct:35:3,crunch_decline:')!==0||AS.exos[7].n!==2||AS.exos[7].main!==false||AS.exos[8].key!=='cardio_liss'||AS.exos.length!==9||AS.sname!=='PUSH complet') throw new Error('ECHEC prep '+k+' '+AS.sname)"], { scroll: '.as-scroll' }],
];
