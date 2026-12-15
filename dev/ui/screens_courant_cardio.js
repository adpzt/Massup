// (16/12) DA « Courant » · Cardio du LiveUp (cardio.js, cdc*) : choix des 3 modes, Mode sèche (programme),
// bloc en cours, saisie libre course tapis / dehors / marche, puis une saisie dehors enregistrée (champs Strava dans le log).
const DA = "localStorage.setItem('massup_da','courant');applyDA();try{BILAN.render()}catch(e){}";
const LIVE = "asOpen();AS.step='exo';AS.sname='PUSH';AS.startTs=Date.now();AS.exos=[asMakeExo('cardio_liss',true)];AS.cur=0;AS.setIdx=1;AS.phase='work';asRender()";
const O = { scroll: '#asOverlay .as-scroll' };
module.exports = [
  ['c_cardio_pick', [DA, LIVE], O],
  ['c_cardio_seche', [DA, LIVE, "cdcPick('seche')"], O],
  ['c_cardio_step', [DA, LIVE, "cdcPick('seche')", "cdcSecheGo(3);cdcStepNav(1);asCardioCur().cdc.t0=Date.now()-132000;asRender()"], O],
  ['c_cardio_step_cool', [DA, LIVE, "cdcPick('seche')", "cdcSecheGo(3);asRunBlockFeel(1,'ok');asRunBlockFeel(3,'dur');asCardioCur().cdc.i=4;asCardioCur().cdc.pz=Date.now();asRender()"], O],
  ['c_cardio_step_edit', [DA, LIVE, "cdcPick('seche')", "cdcSecheGo(3);cdcStepNav(1);asRunBlockFeel(1,'facile');asRunStepEdit(1)"], O],
  ['c_cardio_libre_tapis', [DA, LIVE, "cdcPick('course')", "cdcInput(0,'min',20);cdcInput(0,'kmh',8);cdcInput(-1,'hr',152);cdcRpe(6)"], O],
  ['c_cardio_libre_dehors', [DA, LIVE, "cdcPick('course')", "cdcWhere(1);cdcInput(0,'min',20);cdcInput(-1,'kmM',3.1);cdcInput(-1,'dplusM',24);cdcInput(-1,'hr',152);cdcInput(-1,'hrMax',174);cdcInput(-1,'cad',162);cdcInput(-1,'kcalM',248);cdcRpe(7);cdcPain('genou')"], O],
  // « Autre machine » : le panneau d'avant (escalier, vélo, rameur…) avec le retour aux 3 modes
  ['c_cardio_autre', [DA, LIVE, "cdcPick('autre')", "asCardioType('escalier')"], O],
  ['c_cardio_libre_marche', [DA, LIVE, "cdcPick('marche')", "cdcRpe(3)"], O],
  // Saisie dehors enregistrée : les champs Strava sont dans le log (live.exos[].cardio), l'objectif « Courir » est coché
  ['c_cardio_saved', [DA, `(function(){
    ${LIVE};cdcPick('course');cdcWhere(1);cdcInput(0,'min',20);cdcInput(-1,'kmM',3.1);cdcInput(-1,'dplusM',24);cdcInput(-1,'hr',152);cdcInput(-1,'hrMax',174);cdcInput(-1,'cad',162);cdcInput(-1,'vmax',11.2);cdcRpe(7);cdcPain('genou');
    var before=runWeekAuto(rankMonday(todayStr()));
    AS.end=AS.end||{};asCardioDone();asPersistLog();
    var l=DB.logs.find(function(x){return String(x.id)===String(AS.savedLogId);}), cx=l&&l.live.exos[0], c=cx&&cx.cardio;
    if(!c||c.type!=='course'||c.out!==1||c.hrMax!==174||c.cad!==162||c.vmax!==11.2||c.rpe!==7||c.pain!=='genou'||c.res.km!==3.1||c.res.dplus!==24||cx.cdc!==undefined) throw new Error('ECHEC log cardio courant '+JSON.stringify(cx));
    if(cx.sets[0].feel!=='dur') throw new Error('ECHEC ressenti '+JSON.stringify(cx.sets));
    if(runWeekAuto(rankMonday(todayStr()))!==before+1) throw new Error('ECHEC objectif Courir');
    asHideOverlay();renderBilanWeekNut();showDayModal(todayStr());
  })()`], { scroll: '#dayModal .modal,#dayModal' }],
];
