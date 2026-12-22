// (16/12) DA « Courant » · Cardio du LiveUp (cardio.js, cdc*) : choix des 3 modes, Mode sèche (programme),
// bloc en cours, saisie libre course tapis / dehors / marche, puis une saisie dehors enregistrée (champs Strava dans le log).
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const LIVE = "asOpen();AS.step='exo';AS.sname='PUSH';AS.startTs=Date.now();AS.sid='s1';AS.exos=[asMakeExo('pecdeck',false),asMakeExo('cardio_liss',true)];AS.exos[0].status='done';AS.exos[0].sets=[{reps:10,feel:'dur',w:50,t:Date.now()-9e5},{reps:9,feel:'echec',w:50,t:Date.now()-7e5}];AS.cur=1;AS.setIdx=1;AS.phase='work';asRender()";
const O = { scroll: '#asOverlay .as-scroll' };
module.exports = [
  ['c_cardio_pick', [DA, LIVE], O],
  ['c_cardio_seche', [DA, LIVE, "cdcPick('seche')"], O],
  ['c_cardio_step', [DA, LIVE, "cdcPick('seche')", "cdcSecheGo(3);cdcStepNav(1);asCardioCur().cdc.t0=Date.now()-132000;asRender()"], O],
  ['c_cardio_step_cool', [DA, LIVE, "cdcPick('seche')", "cdcSecheGo(3);asRunBlockFeel(1,'ok');asRunBlockFeel(3,'dur');asCardioCur().cdc.i=4;asCardioCur().cdc.pz=Date.now();asRender()"], O],
  ['c_cardio_step_edit', [DA, LIVE, "cdcPick('seche')", "cdcSecheGo(3);cdcStepNav(1);asRunBlockFeel(1,'facile');asRunStepEdit(1)"], O],
  ['c_cardio_libre_tapis', [DA, LIVE, "cdcPick('course')", "cdcInput(0,'min',20);cdcInput(0,'kmh',8);cdcInput(-1,'hr',152);cdcRpe(6)"], O],
  ['c_cardio_mix_walk', [DA, LIVE, "cdcPick('mix')", "cdcMixSetV('walk');cdcMixLoad(30)"], O],
  ['c_cardio_mix_hiit', [DA, LIVE, "cdcPick('mix')", "cdcMixSetV('hiit');cdcMixLoad(20)"], O],
  ['c_cardio_pain_type', [DA, LIVE, "cdcPick('course')", "cdcInput(0,'min',12);cdcInput(0,'kmh',8);cdcRpe(8);cdcPain('mollet');cdcPainK('courb')"], O],
  ['c_cardio_libre_dehors', [DA, LIVE, "cdcPick('course')", "cdcWhere(1);cdcInput(0,'min',20);cdcInput(-1,'kmM',3.1);cdcInput(-1,'dplusM',24);cdcInput(-1,'hr',152);cdcInput(-1,'hrMax',174);cdcInput(-1,'cad',162);cdcInput(-1,'kcalM',248);cdcRpe(7);cdcPain('genou')"], O],
  // Marche + course hors programme (17/12), avec les vrais chiffres d'Adrien ; 6 blocs ; puis enregistré et relu dans la fiche du jour
  ['c_cardio_mix', [DA, LIVE, "cdcPick('mix')", "cdcInput(-1,'kmM',0.92);cdcInput(-1,'kcalM',78);cdcRpe(5)"], { scroll: '#asOverlay .cdc-mid' }],
  ['c_cardio_mix_long', [DA, LIVE, "cdcPick('mix')", "cdcMixAdd('r');cdcMixAdd('w');cdcMixAdd('r')"], { scroll: '#asOverlay .cdc-mid' }],
  ['c_cardio_mix_saved', [DA, `(function(){asOpen();asStartCardio();cdcPick('mix');cdcInput(-1,'kmM',0.92);cdcInput(-1,'kcalM',78);cdcRpe(5);asCardioDone();asPersistLog();
    var l=DB.logs.find(function(x){return String(x.id)===String(AS.savedLogId);}), c=l&&l.live.exos[0].cardio;
    if(!c||c.res.km!==0.92||c.res.kcal!==78||c.res.min!==10||c.plan||runPlanState().done) throw new Error('ECHEC marche+course '+JSON.stringify(c));
    asHideOverlay();showDayModal(todayStr());})()`], { scroll: '#dayModal .modal,#dayModal' }],
  ['a_cardio_mix', ["asOpen();asStartCardio('course')", "asRunFree();cdcMixAdd('w');cdcMixAdd('r')"], O],
  // « Autre machine » (refait le 16/12 soir) : une machine, puis plusieurs paliers sur tapis
  ['c_cardio_autre', [DA, LIVE, "cdcPick('autre')", "cdcFeel('ok')"], { scroll: '#asOverlay .cdc-mid' }],
  ['c_cardio_autre_paliers', [DA, LIVE, "cdcPick('autre')", "cdcMach('marche');cdcAddSeg();cdcStepVal(1,'inc',3);cdcFeel('dur')"], { scroll: '#asOverlay .cdc-mid' }],
  ['c_cardio_rameur', [DA, LIVE.replace("'cardio_liss'", "'cardio_rameur'")], { scroll: '#asOverlay .cdc-mid' }],
  ['c_cardio_seche_long', [DA, 'asOpen();asStartCardio()', "runPlanState=function(){return {n:14,fails:0,done:13,last:null};};cdcPick('seche')"], O],
  // Cardio seul (bouton Cardio de « Quel programme ? ») : rien de commencé, croix + retour ; puis la feuille « Arrêter ce cardio ? »
  ['c_cardio_solo', [DA, 'asOpen();asStartCardio()'], O],
  ['c_cardio_solo_step', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1)"], O],
  ['c_cardio_solo_ask', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1);cdcStepNav(1);cdcLeave()"]],
  ['c_cardio_ask', [DA, LIVE, "cdcPick('seche')", "cdcSecheGo(1);cdcStepNav(1);cdcLeave()"]],
  ['c_cardio_corriger', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1);asRunBlockFeel(1,'ok');asRunBlockFeel(3,'dur');asCardioDone()", 'asBackToExo()'], { scroll: '#asOverlay .cdc-mid' }],
  ['c_cardio_bulle', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1);cdcStepNav(1);asMinimize()"]],
  ['c_cardio_libre_marche', [DA, LIVE, "cdcPick('marche')", "cdcRpe(3)"], O],
  // Message « Course enregistrée » (16/12) : absent sur les questions de fin, présent à l'arrivée sur le bilan
  // 22/12 : fin du mode sèche = ce que le tapis affiche + douleur ; cardio seul = bilan d'une seule page
  ['c_cardio_seche_fin', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1);asRunBlockFeel(1,'ok');asRunBlockFeel(3,'dur');asCardioCur().cdc.i=asCardioCur().cardio.segs.length-1;cdcSecheFin();cdcInput(-1,'kmM','2,8');cdcInput(-1,'kcalM','200');cdcPain('mollet');cdcPainK('courb')"], O],
  ['c_cardio_solo_bilan', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1);asRunBlockFeel(1,'ok');asRunBlockFeel(3,'dur');cdcSecheFin();cdcInput(-1,'kmM','2,8');cdcInput(-1,'kcalM','200');asCardioDone();asPersistLog();AS.step='report';AS.repIdx=0;asRepNav(1);if(AS.repIdx!==0)throw new Error('ECHEC bilan cardio seul : '+AS.repIdx);var r=AS.exos[0].cardio.res;if(r.km!==2.8||r.kcal!==200)throw new Error('ECHEC machine '+JSON.stringify(r));asRender()"], O],
  ['c_cardio_fin_questions', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1);asRunBlockFeel(1,'ok');asRunBlockFeel(3,'dur');asCardioDone()"], O],
  ['c_cardio_fin_toast', [DA, 'asOpen();asStartCardio()', "cdcPick('seche')", "cdcSecheGo(1);asRunBlockFeel(1,'ok');asRunBlockFeel(3,'dur');asCardioDone();asSaveAndReport()"]],
  // Saisie dehors enregistrée : les champs Strava sont dans le log (live.exos[].cardio), l'objectif « Courir » est coché
  ['c_cardio_saved', [DA, `(function(){
    ${LIVE};cdcPick('course');cdcWhere(1);cdcInput(0,'min',20);cdcInput(-1,'kmM',3.1);cdcInput(-1,'dplusM',24);cdcInput(-1,'hr',152);cdcInput(-1,'hrMax',174);cdcInput(-1,'cad',162);cdcInput(-1,'vmax',11.2);cdcRpe(7);cdcPain('genou');
    var before=runWeekAuto(rankMonday(todayStr()));
    AS.end=AS.end||{};asCardioDone();asPersistLog();
    var l=DB.logs.find(function(x){return String(x.id)===String(AS.savedLogId);}), cx=l&&l.live.exos[1], c=cx&&cx.cardio;
    if(!c||c.type!=='course'||c.out!==1||c.hrMax!==174||c.cad!==162||c.vmax!==11.2||c.rpe!==7||c.pain!=='genou'||c.res.km!==3.1||c.res.dplus!==24||cx.cdc!==undefined) throw new Error('ECHEC log cardio courant '+JSON.stringify(cx));
    if(cx.sets[0].feel!=='dur') throw new Error('ECHEC ressenti '+JSON.stringify(cx.sets));
    if(runWeekAuto(rankMonday(todayStr()))!==before+1) throw new Error('ECHEC objectif Courir');
    asHideOverlay();renderBilanWeekNut();showDayModal(todayStr());
  })()`], { scroll: '#dayModal .modal,#dayModal' }],
];
