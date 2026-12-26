// ══════════════════════════════════════════════════
// BILAN DE LA SEMAINE — recap plein écran du lundi + déclaration nutrition
// (petits-déj = grosse importance, shakers = importance moyenne → RP au check hebdo)
// ══════════════════════════════════════════════════
var WR=null;
// La dernière semaine close (lundi→dimanche terminé) de la saison courante, non encore déclarée.
// Dès le DIMANCHE 20h (demande Adrien 02/08), la semaine qui se termine le soir même devient déclarable —
// aligné sur le check hebdo du rank (dimanche 20h).
// 09/11 (Adrien : « j'ai eu mon bilan alors que je n'avais pas pu tout rafraîchir ») : une semaine v5 n'est proposée
// qu'après un ↻ fait après son dimanche 20 h ET Yazio relu après ce ↻ (mêmes conditions que la gravure) — sinon
// wrWaitWeek() la renvoie et la page Bilan affiche « fais ↻ d'abord ».
// 23/11 (Adrien : « attendre le lendemain matin après avoir entré le sommeil + refresh, et compter le dimanche ») :
// dès la semaine du 23/11, le bilan (et la gravure) attend le LUNDI matin : nuit du dimanche renseignée + ↻ fait
// après minuit (le dimanche est alors un jour complet : kcal, protéines, pas). Les nuits de la semaine deviennent
// celles du lundi soir au dimanche soir (avant : du dimanche d'avant au samedi). Semaines d'avant : inchangées.
// 23/11 (Adrien : « si tu peux changer et faire maj la semaine dernière ») : appliqué dès la semaine du 16/11,
// déjà gravée le 23/11 à 10 h 41 (16/20) avec l'ancienne règle → regravée UNE fois (wkv 2, voir noteGravValid).
var WR_MORNING_FROM='2026-11-16';
function wrNightKey(ws,n){ return rankAddDays(ws,ws>=WR_MORNING_FROM?n:n-1); } // n = 0…6
function wrSunNightIn(ws){ var e=(DB.sleepLog||{})[rankAddDays(ws,6)]; return !!(e&&e.bed&&e.wake); }
// null = prêt · 'time' (avant lundi 5 h) · 'sleep' (nuit du dimanche pas encore notée) · 'refresh' (↻ à faire)
function wrWaitReason(ws){
  if(ws<NOTE_V5_START) return null;
  var r=noteRefreshAt(), now=Date.now();
  if(ws<WR_MORNING_FROM){ if(r<new Date(rankAddDays(ws,6)+'T20:00:00').getTime()) return 'refresh'; }
  else{
    var mon=rankAddDays(ws,7);
    if(now<new Date(mon+'T05:00:00').getTime()) return 'time';
    if(noteOff(ws)) return null; // hors note : le bilan s'ouvre sans attendre la nuit ni le ↻
    // Nuit oubliée : on n'attend plus à partir du mardi 5 h (le bilan ne reste jamais bloqué)
    if(!wrSunNightIn(ws)&&now<new Date(rankAddDays(ws,8)+'T05:00:00').getTime()) return 'sleep';
    if(r<new Date(mon+'T00:00:00').getTime()) return 'refresh';
  }
  if(!(typeof INTAKE!=='undefined'&&INTAKE.ready&&INTAKE.ready()&&INTAKE.syncAt&&INTAKE.syncAt()>=r)) return 'refresh';
  return null;
}
function wrDataReady(ws){ return !wrWaitReason(ws); }
// Libellé + action de l'alerte d'attente (page Bilan)
function wrWaitInfo(ws){
  var w=wrWaitReason(ws);
  if(w==='time') return {lbl:'lundi dès 5 h',act:'BILAN.refresh()'};
  if(w==='sleep') return {lbl:'ta nuit d’abord',act:"BILAN.sheet('nuit')"};
  return {lbl:'↻ d’abord',act:'BILAN.refresh()'};
}
function wrPendingWeek(){ var w=wrPendingWeekRaw(); return w&&wrDataReady(w)?w:null; }
function wrWaitWeek(){ var w=wrPendingWeekRaw(); return w&&!wrDataReady(w)?w:null; }
function wrPendingWeekRaw(){
  var season=rankCurrentSeason();
  var today=todayStr();
  if(today<season.start) return null;
  var lastMonday=rankMonday(today);
  var target=rankAddDays(lastMonday,-7); // la semaine précédente, close dimanche soir
  // (avant le 23/11 : dès le dimanche 20 h, la semaine en cours se déclarait — supprimé, le bilan attend le lundi matin)
  if(target<rankMonday(season.start)) return null;
  // il faut au moins une séance salle dans la saison avant/pendant cette semaine
  var hasSalle=(DB.logs||[]).some(function(l){return l.date>=season.start&&l.date<=rankAddDays(target,6)&&rankLogIsSalle(l);});
  if(!hasSalle) return null;
  var answered=DB.rank&&DB.rank.weekly&&DB.rank.weekly[target];
  return answered?null:target;
}
function renderWeeklyRecapWidget(){
  if(!document.getElementById('weeklyRecapWidget')){ try{ BILAN.render(); }catch(e){} return; } // page Bilan v6 (bilan.js)
  var el=document.getElementById('weeklyRecapWidget'); if(!el) return;
  var h='';
  // (12/10) Abonnement push perdu, pas réparable sans un tap : on le dit en haut du Bilan
  // au lieu de laisser 2 jours sans rappel ni fin de repos, sans un mot
  if(_pushState&&_pushState.state==='lost'){
    var denied=_pushState.reason==='denied';
    h+='<button class="wr-widget" onclick="'+(denied?'openSettings()':'enablePushNotifications()')+'">'
      +'<span class="wr-w-ico">&#x1F515;</span>'
      +'<span class="wr-w-txt"><strong>Notifications coup&#xE9;es sur cet appareil</strong><br>'
      +'<small>'+(denied?'Bloqu&#xE9;es dans R&#xE9;glages iOS &#x203A; Notifications &#x203A; MASSUP'
        :'Rappels et fin de repos n\'arrivent plus &#x2014; touche ici pour les r&#xE9;activer')+'</small></span>'
      +'<span class="wr-w-arr">&#x203A;</span></button>';
  }
  if(typeof SPORT!=='undefined'&&SPORT.active()){
    h+='<button class="wr-widget" onclick="SPORT.resume()">'
      +'<span class="wr-w-ico">&#x1F3C3;</span>'
      +'<span class="wr-w-txt"><strong>Course en cours</strong><br><small>Touche pour reprendre &#x2014; et renseigner tes stats en rentrant</small></span>'
      +'<span class="wr-w-arr">&#x203A;</span></button>';
  }
  var wk=wrPendingWeek();
  if(wk){
    h+='<button class="wr-widget" onclick="wrOpen(\''+wk+'\')">'
      +'<span class="wr-w-ico">&#x1F4CA;</span>'
      +'<span class="wr-w-txt"><strong>Ton bilan de la semaine est pr&#xEA;t</strong><br>'
      +'<small>Semaine du '+formatDateFr(wk)+' &#x2014; nutrition, pas, sommeil et ta note</small></span>'
      +'<span class="wr-w-arr">&#x203A;</span></button>';
  }
  var mk=null;
  try{ mk=mrPendingMonth(); }catch(e){}
  if(mk){
    h+='<button class="wr-widget mr-widget" onclick="mrOpen(\''+mk+'\')">'
      +'<span class="wr-w-ico">&#x1F5D3;</span>'
      +'<span class="wr-w-txt"><strong>Ton bilan du mois est pr&#xEA;t</strong><br>'
      +'<small>'+mrMonthLabel(mk)+' &#x2014; charges, ex&#xE9;cution, records&#x202F;: tout ton mois en face</small></span>'
      +'<span class="wr-w-arr">&#x203A;</span></button>';
  }
  el.innerHTML=h;
}
// ── « Cette semaine » (sous la carte profil) : coche quotidienne petit-déj / shaker ──
// Alimente DB.nutrition[date].petit_dej / .shaker → préremplit le bilan du lundi (à confirmer).
// Compteur hebdo : on compte les 7 jours de la semaine (les coches sont déclaratives, un tap = +1)
function nutWeekCount(field,weekStart){
  var c=0;
  for(var i=0;i<7;i++){
    var e=DB.nutrition[rankAddDays(weekStart,i)];
    if(!e||!e[field]) continue;
    c+=(typeof e[field]==='number')?e[field]:1; // `maison` compte les repas (0-2/jour)
  }
  return c;
}
// Plafond du compteur hebdo par case (12/10) : 14 plats maison (2/jour), 3 sorties course, 7 sinon
// 16/12 (Adrien) : « Soin » = skincare (1 par jour) et brossage de dents (matin + soir), hors de toute note
function nutPerDay(field){ return field==='maison'||field==='dents'?2:1; }
function nutTapMax(field){ return field==='run'?3:field==='taie'?1:7*nutPerDay(field); }
// ── Skincare matin / soir (16/12, Adrien : « skincare matin, skincare soir, avec un bouton info ») ──
// skinM / skinS = 1 par jour, taie = 1 par semaine (DB.nutrition), hors de toute note. `skin` (1 par jour) n'a jamais servi.
// Gels (17/12, remplacent le Curaspot) : Différine le soir, Cutacnyl le matin, jamais au même moment.
// 17/12 soir (Adrien : « que ça se mette à jour automatiquement ») : skinM / skinS sont cochés à leur VRAIE date (skinTap) et
// gelsState rejoue l'historique depuis DB.profile.suppl.gels. Seules les vraies applications font avancer un palier :
// 1 Différine un soir sur deux (7 fois) · 2 chaque soir (14) · 3 + Cutacnyl un matin sur deux (7) · 4 chaque matin (42) ·
// 5 Cutacnyl tous les 3 jours · 6 Différine seule, dès 90 jours après le premier Cutacnyl (ordonnance : 3 mois maximum).
// Un soir raté = un soir de repos : la Différine revient dès le lendemain. 14 jours sans Différine, ou « Ma peau pèle »
// (skinP, pause de 3 jours) = un palier en arrière. (gelsS / gelsM : ne servent plus qu'à skinDates1217.)
var GELS_NEED={1:7,2:14,3:7,4:42}, GELS_BACK={1:1,2:1,3:2,4:3,5:3,6:1}, GELS_GAP=14, GELS_PAUSE=3, GELS_MAX=90;
function skinDiff(a,b){ return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5); }
// Jour concerné par la coche : avant 5 h, tout compte pour la veille — matin compris (24/12 : le matin basculait à minuit)
function skinDay(k){ return creaNowDay(); }
function skinOn(k,d){ var e=DB.nutrition[d]; return !!(e&&e[k]); }
// Consignes du jour D, d'après les jours d'AVANT (et la peau signalée ce jour-là) : cocher D ne change que les suivants
function gelsState(D){
  var p=DB.profile&&DB.profile.suppl; if(!p||!p.gels) return null;
  D=D||creaNowDay(); if(D<p.gels) D=p.gels;
  var st=1,c=0,lastS=null,lastM=null,firstM=null,ref=p.gels,pause=null;
  for(var d=p.gels;;d=rankAddDays(d,1)){
    if(skinOn('skinP',d)){ if(!pause||d>pause){ st=GELS_BACK[st]; c=0; } pause=rankAddDays(d,GELS_PAUSE-1); ref=pause; }
    var off=!!(pause&&d<=pause);
    if(!off&&skinDiff(ref,d)>GELS_GAP){ st=GELS_BACK[st]; c=0; ref=d; }
    if(st>=3&&firstM&&skinDiff(firstM,d)>=GELS_MAX){ st=6; c=0; }
    var soir=!off&&(st>1||!lastS||skinDiff(lastS,d)>=2);
    var matin=!off&&(st===4||(st===3&&(!lastM||skinDiff(lastM,d)>=2))||(st===5&&(!lastM||skinDiff(lastM,d)>=3)));
    if(d>=D) return {stage:st,soir:soir,matin:matin,left:GELS_NEED[st]?GELS_NEED[st]-c:0,pause:off?pause:null,cut:!(firstM&&skinDiff(firstM,d)>=GELS_MAX),fin:firstM?rankAddDays(firstM,GELS_MAX):null};
    if(matin&&skinOn('skinM',d)){ lastM=d; firstM=firstM||d; if(st===3||st===4) c++; }
    if(soir&&skinOn('skinS',d)){ lastS=ref=d; if(st<3) c++; }
    if(GELS_NEED[st]&&c>=GELS_NEED[st]){ st++; c=0; }
  }
}
// Premier jour non coché à remplir : aujourd'hui, sinon le jour oublié le plus récent de la semaine (null : tout est coché)
function skinFreeDay(k){
  var t=skinDay(k), m=rankMonday(t);
  for(var d=t;d>=m;d=rankAddDays(d,-1)) if(!skinOn(k,d)) return d;
  return null;
}
function skinLastDay(k){
  var m=rankMonday(creaNowDay());
  for(var i=6;i>=0;i--){ var d=rankAddDays(m,i); if(skinOn(k,d)) return d; }
  return null;
}
function skinSet(k,d,on){ ensureNutriDay(d)[k]=!!on; pruneNutriDay(d); saveDB(); renderBilanWeekNut(); }
// Une fois : les coches de la semaine des gels étaient rangées à partir du lundi → celles d'après l'achat passent à leur vraie date
function skinDates1217(){
  var p=DB.profile&&DB.profile.suppl; if(!p||!p.gels||p.gelsD) return;
  var w=rankMonday(p.gels), cur=todayStr();
  [['skinS',p.gelsS],['skinM',p.gelsM]].forEach(function(x){
    var k=x[0], n=nutWeekCount(k,w), b=Math.min(n,Number(x[1])||0), plus=n-b;
    nutWeekFill(k,w,Math.min(b,skinDiff(w,p.gels)));
    for(var d=p.gels;plus>0&&d<=cur&&d<=rankAddDays(w,6);d=rankAddDays(d,1),plus--) ensureNutriDay(d)[k]=true;
  });
  p.gelsD=1; saveDB(); return true;
}
// ── Ongles (16/12, Adrien) : « Tu t'es rongé les ongles ? » Non / Oui → nombre de doigts + intensité (3 niveaux) ──
// DB.ongles[date]={n,i,at} ; hors de toute note, aucun compteur de jours d'affilée. Un jour sans réponse reste vide :
// il n'est jamais compté comme un « Non » ni comme un écart. Avant 5 h, « aujourd'hui » = la veille (creaNowDay).
var ONG_FROM='2026-12-16', ONG_LVL=['','Un peu','Moyen','Fort'];
function ongGet(d){ var e=DB.ongles&&DB.ongles[d]; return e&&!e.del&&e.n!=null?e:null; }
function ongSet(d,n,i){ // n null = effacer la réponse du jour (tombstone datée, pour la synchro)
  if(d<ONG_FROM||d>creaNowDay()) return false;
  if(!DB.ongles) DB.ongles={};
  var e={at:Date.now()};
  if(n==null) e.del=1; else { e.n=Math.max(0,Math.min(10,Math.round(n))); if(e.n&&i>=1&&i<=3) e.i=i; }
  DB.ongles[d]=e; saveDB(); return true;
}
function ongWeek(ws){
  var o={ws:ws,rep:0,sans:0,doigts:0};
  for(var k=0;k<7;k++){ var e=ongGet(rankAddDays(ws,k)); if(!e) continue; o.rep++; if(e.n) o.doigts+=e.n; else o.sans++; }
  return o;
}
// Semaines avec au moins une réponse, la plus récente d'abord
function ongWeeks(max){
  var L=[], first=rankMonday(ONG_FROM);
  for(var w=rankMonday(creaNowDay());w>=first&&L.length<max;w=rankAddDays(w,-7)){ var o=ongWeek(w); if(o.rep) L.push(o); }
  return L;
}
// Draps une semaine sur deux, avec la taie (repère : semaine du 14/12/2026)
function drapsWeek(ws){ return Math.round((new Date(ws+'T12:00:00')-new Date('2026-12-14T12:00:00'))/604800000)%2===0; }
// 16/12 (Adrien : « un compteur shaker me sert à rien, des fois je prends la créatine et pas le collagène ») : un jour de
// shaker = un jour avec lait ET collagène (la créatine a sa propre jauge). L'ancien « + Shaker » compte toujours s'il est
// utilisé. Avant la semaine où les deux sont activés (04/01), rien ne change.
function shakerWeekDays(ws){
  var tap=nutWeekCount('shaker',ws);
  return shakerOnWeek(ws)?Math.max(tap,Math.min(nutWeekCount('lait',ws),nutWeekCount('colla',ws))):tap;
}
// Grammes ajoutés automatiquement par des shakers ce jour-là (ancien format : creaAuto = 1 → 5 g)
function creaAutoOf(e){ return !e||!e.creaAuto?0:e.creaAuto===1?5:Number(e.creaAuto)||0; }
// Retire les grammes automatiques d'un jour (tous, ou `g` au plus) — jamais une saisie faite à la main
function creaUnAuto(d,g){
  var e=DB.nutrition&&DB.nutrition[d], a=creaAutoOf(e); if(!a) return;
  var take=g==null?a:Math.min(a,g);
  e.crea=Math.max(0,(Number(e.crea)||0)-take); if(a-take>0) e.creaAuto=a-take; else delete e.creaAuto;
  if(!e.crea) delete e.crea; pruneNutriDay(d);
}
// −1 sur un compteur de semaine (27/11 : toucher le chiffre pour retirer un tap de travers, sans devoir faire le tour jusqu'à ↺).
// Shaker −1 : retire les 5 g automatiques d'aujourd'hui et redescend lait / kiwi / collagène s'ils avaient suivi le shaker.
function nutUntapWeek(field){
  var monday=rankMonday(creaNowDay()), prev=nutWeekCount(field,monday); if(prev<=0) return; // 24/12 : avant 5 h, la veille ET sa semaine
  var next=prev-1, snap=objDaySnap(monday);
  nutWeekFill(field,monday,next);
  if(field==='shaker'){
    creaUnAuto(creaNowDay(),5);
    ['lait','kiwi','colla'].forEach(function(f){ if(nutWeekCount(f,monday)===prev) nutWeekFill(f,monday,next); });
  }
  objDaySave(snap,monday);
  saveDB();
  renderBilanWeekNut();
}
// Remplit un compteur de semaine à n (jours lun→dim ; `maison` : 2 par jour)
function nutWeekFill(field,monday,n){
  var per=nutPerDay(field);
  for(var i=0;i<7;i++){
    var d=rankAddDays(monday,i), v=Math.max(0,Math.min(per,n-i*per));
    if(v>0){ ensureNutriDay(d)[field]=per>1?v:true; }
    else if(DB.nutrition[d]){ DB.nutrition[d][field]=per>1?0:false; pruneNutriDay(d); }
  }
}
// ── Mémo du jour (17/12, Adrien) : les compteurs remplissent la semaine du lundi au dimanche, donc rien n'y dit ce qui a été touché
// AUJOURD'HUI. DB.objDay le retient à part : le chiffre devient bleu (1 fois) ou violet (2 fois et plus). Journée = jusqu'à 5 h, comme
// la créatine. Affichage seulement : aucun objectif ni note ne le lit.
var OBJ_DAY_K=['maison','shaker','lait','kiwi','colla','zinc','vitd','huile','dents','taie','run'];
function objDaySnap(monday){ var s={}; OBJ_DAY_K.forEach(function(k){ s[k]=nutWeekCount(k,monday); }); return s; }
function objDaySave(snap,monday){
  if(!DB.objDay) DB.objDay={};
  var d=creaNowDay(), old=rankAddDays(d,-35), at=Date.now(); // 20/12 : 35 jours (le brossage noté en dépend)
  OBJ_DAY_K.forEach(function(k){
    var dl=nutWeekCount(k,monday)-snap[k]; if(!dl) return;
    if(dl>0){ (DB.objDay[d]||(DB.objDay[d]={}))[k]={n:objDayMan(k,d)+dl,at:at}; return; }
    // 20/12 : un retrait (−1, remise à 0) part du jour noté le plus récent de la semaine, pas forcément d'aujourd'hui
    for(var x=d;x>=monday&&dl<0;x=rankAddDays(x,-1)){ var n=objDayMan(k,x); if(!n) continue; var t=Math.min(n,-dl); DB.objDay[x][k]={n:n-t,at:at}; dl+=t; }
  });
  Object.keys(DB.objDay).forEach(function(x){ if(x<old) delete DB.objDay[x]; });
}
// Combien de fois aujourd'hui ? Créatine et skincare sont déjà notés à leur vraie date ; une course enregistrée compte toute seule.
function objDayN(k){ return objDayAt(k,k==='skinM'||k==='skinS'?skinDay(k):creaNowDay()); }
// Combien de fois le jour d ? (20/12, Adrien : « comme pour la créatine, une page qui dit tel jour 1 fois, tel jour 2 fois »)
function objDayAt(k,d){
  if(k==='crea') return creaPrises(d);
  if(k==='skinM'||k==='skinS') return skinOn(k,d)?1:0;
  var n=objDayMan(k,d);
  if(k==='run') n=Math.max(n,(DB.logs||[]).filter(function(l){ return l&&l.date===d&&cardioLogHasRun(l); }).length);
  return n;
}
function objDayMan(k,d){ var e=DB.objDay&&DB.objDay[d]; return (e&&e[k]&&e[k].n)||0; }
// Corrige un jour précis de la semaine en cours (feuille « jour par jour ») : ±1 sur le compteur de la semaine ET sur ce jour.
// Skincare : coche réelle du jour. Le shaker n'est jamais modifié ici (il entraîne la créatine).
function objDayStep(k,d,dl){
  var now=creaNowDay(), mon=rankMonday(now); if(d<mon||d>now||k==='shaker'||k==='crea') return false;
  if(k==='skinM'||k==='skinS'){ var on=skinOn(k,d); if(dl>0===on) return false; skinSet(k,d,dl>0); return true; }
  var cur=nutWeekCount(k,mon), n0=objDayMan(k,d), nx=cur+dl;
  if(nx<0||nx>nutTapMax(k)||(dl<0&&n0<=0)||(dl>0&&n0>=nutPerDay(k))) return false;
  nutWeekFill(k,mon,nx);
  if(!DB.objDay) DB.objDay={};
  (DB.objDay[d]||(DB.objDay[d]={}))[k]={n:n0+dl,at:Date.now()};
  saveDB(); renderBilanWeekNut(); return true;
}
// Tap = +1 sur la semaine (stocké en remplissant les jours lun→dim) · après 7, retour à 0.
// 24/12 (Adrien : « à 0 h 45, on est encore mercredi ») : la nuit de dimanche à lundi, avant 5 h, c'est encore la semaine d'avant.
function nutTapWeek(field){
  var now=creaNowDay(), monday=rankMonday(now);
  var max=nutTapMax(field), per=nutPerDay(field);
  var prev=nutWeekCount(field,monday), next=(prev+1)%(max+1);
  if(field==='shaker'&&!shakerOnDay(now)&&next>prev){ showToast('🥤 Shaker désactivé : active le lait Alpro et le collagène d’abord'); return; }
  var snap=objDaySnap(monday);
  nutWeekFill(field,monday,next);
  // 26/11 (Adrien) : un shaker = lait Alpro (calcium) + kiwi (vitamine C) + collagène + 5 g de créatine, toujours.
  // +1 shaker → chaque élément monte jusqu'au nombre de shakers (un kiwi pris seul avant n'est pas compté deux fois),
  // le collagène seulement s'il a démarré, et 5 g comptés AUJOURD'HUI dans le réservoir (si rien de plus n'est noté).
  // Shaker remis à 0 → seuls les 5 g ajoutés automatiquement cette semaine sont retirés (jamais une saisie à la main).
  if(field==='shaker'){
    var t=now;
    if(next>prev){
      // 27/11 (Adrien) : les 5 g du shaker S'AJOUTENT à ce qui est déjà noté (5 g dans l'eau le matin + shaker = 10 g), plafond 10 g
      var et=ensureNutriDay(t), before=creaDose(t), after=Math.min(10,before+5);
      if(after>before){ et.crea=after; et.creaAuto=creaAutoOf(et)+(after-before); }
      try{ showToast('🥤 Shaker +1 · créatine aujourd’hui : '+after+' g'); }catch(e){}
      ['lait','kiwi','colla'].forEach(function(f){ if((f==='kiwi'||supplOn(f,t))&&nutWeekCount(f,monday)<next) nutWeekFill(f,monday,nutWeekCount(f,monday)+1); });
    } else if(next===0){
      for(var j=0;j<7;j++){ creaUnAuto(rankAddDays(monday,j),null); }
    }
  }
  objDaySave(snap,monday);
  saveDB();
  renderBilanWeekNut();
}
// Cardios AUTO-détectés dans la semaine : exos cat cardio des LiveUps + séances manuelles
// marquées cardio (case « ça comptait cardio » sur course, foot, escalade... — 04/08)
function cardioWeekAuto(monday){
  var end=rankAddDays(monday,6), c=0;
  (DB.logs||[]).forEach(function(l){
    if(l.date<monday||l.date>end) return;
    if(l.cardio) c++;
    if(!l.live||!l.live.exos) return;
    l.live.exos.forEach(function(x){ if(exoIsCardio(x.key)&&liveExoCounted(x)) c++; });
  });
  return c;
}
// Sorties course de la semaine (12/10) : séances « Un autre sport ? › Course » du calendrier
// + course sur tapis saisie dans le cardio d'un LiveUp (19/10, cardio.js)
function runWeekAuto(monday){
  var end=rankAddDays(monday,6);
  return (DB.logs||[]).filter(function(l){ return l.date>=monday&&l.date<=end&&cardioLogHasRun(l); }).length;
}
// Séances de la semaine avec au moins un exo ABDO compté (objectif « abdos » de la Sèche, 04/11 — automatique)
function abdoWeekAuto(monday){
  var end=rankAddDays(monday,6);
  return (DB.logs||[]).filter(function(l){
    if(l.date<monday||l.date>end) return false;
    if(l.live&&l.live.exos) return l.live.exos.some(function(x){ var i=findExoIndex(x.key); return i&&i.exo&&i.exo.cat==='abdo'&&liveExoCounted(x); });
    return (l.sessions||[]).some(function(sid){ if(sid.indexOf('exo:')!==0) return false; var i=findExoIndex(sid.slice(4)); return !!(i&&i.exo&&i.exo.cat==='abdo'); });
  }).length;
}
function renderBilanWeekNut(){
  if(!document.getElementById('bilanWeekNut')){ try{ BILAN.render(); }catch(e){} return; } // page Bilan v6 (bilan.js)
  var el=document.getElementById('bilanWeekNut'); if(!el) return;
  var monday=rankMonday(creaNowDay());
  var o=nutObjectives(monday); // v3 (12/10) : plat maison obj 10/14 · shaker obj 7 · courir obj 1
  var mai=nutWeekCount('maison',monday), shk=shakerWeekDays(monday);
  var run=Math.max(nutWeekCount('run',monday),runWeekAuto(monday));
  el.innerHTML='<div class="wn-card">'
    +'<div class="wn-title">Cette semaine <span class="wn-hint">tape pour ajouter &#xB7; confirm&#xE9; au bilan du dimanche</span></div>'
    +'<div class="wn-row">'
    +'<button class="wn-tile'+(mai>0?' on':'')+(mai>=o.maison?' full':'')+'" onclick="nutTapWeek(\'maison\')">'
    +'<span class="wn-ico">&#x1F372;</span><span class="wn-count">'+mai+'<small>/'+o.maisonMax+'</small></span><span class="wn-lbl">plats maison<em class="wn-obj">obj. '+o.maison+'</em></span></button>'
    +'<button class="wn-tile'+(shk>0?' on':'')+(shk>=o.shk?' full':'')+'" onclick="nutTapWeek(\'shaker\')">'
    +'<span class="wn-ico">'+o.shkIco+'</span><span class="wn-count">'+shk+'<small>/7</small></span><span class="wn-lbl">cr&#xE9;atine<em class="wn-obj">obj. '+o.shk+'</em></span></button>'
    +'<button class="wn-tile'+(run>0?' on':'')+(run>=o.run?' full':'')+'" onclick="nutTapWeek(\'run\')">'
    +'<span class="wn-ico">&#x1F3C3;</span><span class="wn-count">'+run+'<small>/'+o.run+'</small></span><span class="wn-lbl">courir<em class="wn-obj">'+(monday>=RUN_NOTE_START?'obligatoire':'obj. '+o.run)+'</em></span></button>'
    +'</div></div>';
}
// ── NOTE /20 des bilans (15/08/2026, demande Adrien : « le bilan = juste une note /20 ») ──
// Barème transparent, même logique semaine et mois :
//   assiduité /8  = séances salle vs objectif hebdo
//   exécution /8  = moyenne des notes /20 des LiveUps (sans LiveUp noté : suit l'assiduité)
//   nutrition /4  = petits-déj (obj 4 → 2 pts) + shakers (obj 2 → 2 pts)
// ── Objectifs nutrition hebdo v2 (15/08 soir, demande Adrien) : petits-déj 5/sem · CRÉATINE
// 5 j/sem (remplace le suivi shakers — MÊME champ de stockage `shaker`, seul le label change) ·
// cardio 3/sem mais HORS note (il ne fait ni gagner ni perdre de points).
// Les semaines d'avant le 10/08 se relisent avec leurs objectifs de l'époque (4 pdj / 2 shakers).
var NUT_V2_START='2026-08-10';
// ── Objectifs hebdo v3 (12/10/2026, demande Adrien — « je me laisse aller niveau bouffe ») :
// 🍲 PLAT MAISON (midi + soir = 14 repas/sem, objectif 10, champ `maison` = 0-2 par jour) ·
// 🥤 SHAKER whey + créatine OBLIGATOIRE (objectif 7, même champ `shaker`, il pèse lourd) ·
// 🏃 COURIR 1×/sem (champ `run`, ou séance « course » auto). Tout entre dans la note.
// Les semaines d'avant gardent leur barème (une note ne change jamais par recalcul).
var NUT_V3_START='2026-10-12';
// 01/11/2026 (demandes Adrien) — règles datées, jamais rétroactives :
// · dès la semaine du 02/11 : journée sous 1 000 pas = −0,5 pt sur la note de semaine ; 3 séances = rouge (4 = vert) ;
// · dès la semaine du 07/12 (1er lundi de décembre) : courir 1×/semaine OBLIGATOIRE (sans sortie : −1 pt de plus).
// 09/11 (Adrien : « si je galère à prendre du poids, autant tout commencer en janvier ») : course comptée, malus < 1 000 pas
// et abdo obligatoire passent du 07/12 au LUNDI 04/01/2027 (début de la sèche) ; d'ici là les pas comptent sur 1 point
// (STEPS_FULL_START) au lieu de 2, dès la semaine du 09/11 ; la note est ramenée sur 20 selon son maximum.
// 29/11 (Adrien : « courir et abdos notés à partir de mi-janvier, je veux finir ma prise proprement et y aller tranquille ») :
// course obligatoire + abdo passé noté 0 dès la semaine du lundi 18/01/2027 (avant : 04/01). Malus < 1 000 pas : reste au 04/01.
// 13/12 (Adrien) : plus d'exo abdo obligatoire au LiveUp ; obligatoire (et abdo passé noté 0) dès le lundi 15/02/2027.
var ABDO_REQ_START='2027-02-15';
var STEP_BLOOD_START='2026-11-02', FREQ_STRICT_START='2026-11-02', RUN_REQ_START='2027-01-18', STEPS_MALUS_START='2027-01-04', STEPS_FULL_START='9999-12-31', STEPS_HALF_FROM='2026-11-09';
// 09/11 (Adrien : « trop sévère — douleurs, corps fragile, je préfère écouter mon corps ») : une séance sous l'objectif
// = 3,5/5 d'assiduité (avant 2,5) → 3/4 avec une qualité parfaite = 8,5/10 en Salle. Dès la semaine du 02/11 (pas encore
// gravée le 09/11 ; une note gravée ne change jamais). La barre de fréquence 3/4 redevient grise (fin du « rouge strict »).
// 13/12 (Adrien : « la note des pas, faut la mettre vraiment anecdotique ») : les pas restent sur 1 point pour de bon
// (STEPS_FULL_START repoussé à l'infini ; avant : passage à 2 points le 04/01). Malus < 1 000 pas inchangé (04/01).
var ASSID_SOFT_START='2026-11-02';
// 13/12 (Adrien : « la course, c'est à partir de cette semaine, ça compte ; j'ai déjà couru ») : Course /1 dans la note
// dès la semaine du lundi 07/12 (v5 : pas de course = 0/1, sans malus en plus). L'abdo passé noté 0 reste au 18/01 (RUN_REQ_START).
var RUN_NOTE_START='2026-12-07';
function nutObjectives(ws){
  if(!ws||ws>=CREA.NOTE_FROM) return {v:3,maison:10,maisonMax:14,shk:CREA.SHK_GOAL,shkLbl:'shaker',shkIco:'&#x1F964;',run:1,pdj:0,cardio:0}; // 26/11 : Shaker obj. 5
  if(ws>=NUT_V3_START) return {v:3,maison:10,maisonMax:14,shk:7,shkLbl:'cr&#xE9;atine',shkIco:'&#x1F964;',run:1,pdj:0,cardio:0};
  var v2=ws>=NUT_V2_START;
  return v2?{v:2,pdj:5,shk:5,shkLbl:'cr&#xE9;atine',shkIco:'&#x1F9EA;',cardio:3}
           :{v:1,pdj:4,shk:2,shkLbl:'shakers',shkIco:'&#x1F964;',cardio:2};
}
// Barèmes d'époque v1-v3 (calcul) — l'affichage passe par bilanNoteWeek (gravure + v5) ci-dessous
function bilanNoteWeekCalc(ws){
  var we=rankAddDays(ws,6);
  var logs=(DB.logs||[]).filter(function(l){return l.date>=ws&&l.date<=we;});
  var salle=logs.filter(rankLogIsSalle);
  // ❄ Mode gel (26/08) : ≥2 jours gelés dans la semaine → objectif plafonné à 3 (gelWeekGoal). Rien d'autre.
  var goal=gelWeekGoal(ws);
  var vRatio=Math.min(1,salle.length/Math.max(1,goal));
  var notes=[];
  logs.forEach(function(l){
    var n20=liveLogNote20(l); // notes FIGÉES (15/08)
    if(n20!=null) notes.push(n20);
  });
  var avg=notes.length?notes.reduce(function(a,b){return a+b;},0)/notes.length:null;
  var ans=DB.rank&&DB.rank.weekly&&DB.rank.weekly[ws];
  var pdj=ans?(ans.pdj||0):nutWeekCount('petit_dej',ws);
  var shk=ans?(ans.shaker||0):shakerWeekDays(ws);
  var o=nutObjectives(ws);
  // v3 (12/10) : assiduité /6 · exécution /6 · shaker /3 · plats maison /2 · courir /1 · pas /2.
  // Sans données de pas : calculée sur 18 puis ramenée sur 20 (zéro pénalité à l'aveugle).
  if(o.v===3){
    var mai=ans?(ans.maison||0):nutWeekCount('maison',ws);
    var run=ans?(ans.run||0):Math.max(nutWeekCount('run',ws),runWeekAuto(ws));
    var r1=function(x){ return Math.round(x*10)/10; };
    var a3=vRatio*6, e3=(avg!=null?avg/20:vRatio)*6;
    var sS=Math.min(1,shk/o.shk)*3, sM=Math.min(1,mai/o.maison)*2, sR=Math.min(1,run/o.run)*1;
    var sw3=typeof STEPS!=='undefined'?STEPS.week(ws):null, p3=typeof STEPS!=='undefined'?STEPS.weekPts(ws,2):null;
    var raw3=a3+e3+sS+sM+sR+(p3!=null?p3:0);
    var base3=p3!=null?raw3:raw3*20/18;
    var blood=(ws>=STEP_BLOOD_START&&typeof STEPS!=='undefined'&&STEPS.bloodDays)?STEPS.bloodDays(ws):0;
    var runReq=ws>=RUN_REQ_START, runMiss=runReq&&run<1?1:0;
    var mal3=blood*0.5+runMiss;
    return {v:3,note:Math.max(0,Math.round((base3-mal3)*2)/2),blood:blood,runReq:runReq,runMiss:runMiss,pA:r1(a3),pE:r1(e3),pS:r1(sS),pM:r1(sM),pR:r1(sR),pN:r1(sS+sM+sR),
      pP:p3,stepAvg:sw3?sw3.avg:null,salle:salle.length,goal:goal,avg:avg,maison:mai,shk:shk,run:run,pdj:0,declared:!!ans};
  }
  // 29/09 (demande Adrien) : les PAS entrent dans la note (/3, moyenne ≥ 8 000) et la créatine pèse moins
  // (2 → 1 pt). Barème : assiduité /7 · exécution /7 · petit-déj /2 · créatine /1 · pas /3.
  // Semaine sans données de pas (< 4 jours) : calculée sur 17 pts puis ramenée sur 20 — zéro pénalité à l'aveugle.
  var pA=vRatio*7;
  var pE=(avg!=null?avg/20:vRatio)*7;
  var pN=Math.min(1,pdj/o.pdj)*2+Math.min(1,shk/o.shk)*1;
  var sw=typeof STEPS!=='undefined'?STEPS.week(ws):null, pP=typeof STEPS!=='undefined'?STEPS.weekPts(ws,3):null;
  var raw=pA+pE+pN+(pP!=null?pP:0);
  var note=Math.round((pP!=null?raw:raw*20/17)*2)/2;
  return {note:note,pA:Math.round(pA*10)/10,pE:Math.round(pE*10)/10,pN:Math.round(pN*10)/10,pP:pP,stepAvg:sw?sw.avg:null,
    salle:salle.length,goal:goal,avg:avg,pdj:pdj,shk:shk,declared:!!ans};
}
// ══ NOTATION v5 + GRAVURE (03/11/2026, plan validé par Adrien le 02/11) ══
// Semaine = Salle /10 (assiduité /5 sur weekValue : objectif → 5 · −1 → 2,5 (3,5 dès le 02/11) · −2 → 1 ; qualité /5 = moyenne des /20 ÷ 4)
//         + Nutrition /6 (jours ≥ 2 600 kcal /3 · jours ≥ 135 g de protéines /2 · shaker 7/7 /1 — vraies données Yazio)
//         + Activité /4 (pas /2 · nuits ≥ 7 h /1 · course /1 SEULEMENT dès le 07/12 — avant : note sur 19 ramenée à 20 ;
//           ensuite, pas de course = 0/1, sans malus en plus) ; donnée manquante = 0.
// Malus : −0,5 sans pesée dans la semaine · −0,5 par jour < 1 000 pas DÈS LE 07/12 (comme la course) ;
//         plus de malus « muscle en rouge sang » (03/11).
// 03/11 (Adrien) : la v5 s'applique dès la semaine du lundi 26/10 — cette semaine-là est recalculée (ses éventuelles
// gravures d'un autre barème sont ignorées, voir noteGravOf). Avant le 26/10 : barèmes d'époque (v1-v3), gravés tels quels.
// GRAVURE v5 : le LUNDI matin (≥ 5 h) qui suit la semaine, et seulement si un ↻ (raccourci Santé : Yazio + pas) a été
// fait après le dimanche 20 h ET que Yazio a été relu après ce ↻ ; ensuite la note ne bouge PLUS JAMAIS.
// Dès la semaine du 23/11 : ↻ après lundi 0 h + nuit du dimanche notée (voir wrWaitReason).
// Jamais gravée avant que les données cloud soient chargées (pas de zéros gravés sur un appareil neuf).
var NOTE_V5_START='2026-10-26';
var NOTE_V5={kcalDay:2600,protDay:135,sleepMin:420};
// ── RÉSERVOIR DE CRÉATINE (26/11/2026, demande Adrien) ──
// Réserve en % de la capacité AJOUTÉE par la supplémentation (35 g ; les ~120 g de base ne sont pas dedans).
// Chaque jour : −3 points (≈ −1 g, fixe : sport, eau et jours gelés n'y changent rien), puis + la dose du jour :
// gain = 1,4 × min(g, 5) + 1,0 × min(max(g − 5, 0), 5) → 5 g = +7 (net +4) · 10 g = +12 (net +9) · rien au-delà de 10 g.
// Borné 0-100. Contrôle : à 100 %, 5 g un jour sur deux tient entre 97 et 100 %.
// Dose du jour = DB.nutrition[jour].crea (g, saisie 0 / 5 / 10, corrigeable) ; avant le 26/11, un jour « shaker » (ancien
// compteur créatine) = 5 g. Point de départ : DB.profile.creaStart {date, pct} = réserve au DÉBUT de ce jour (Profil) ;
// sans lui, estimation depuis le 01/08 à 0 %. Un shaker compte toujours 5 g (nutTapWeek). Note : dès la semaine du 30/11.
var CREA={CAP:35,BASE:120,LOSS:3,FULL:95,ORANGE:85,FROM:'2026-11-26',LEGACY_TO:'2026-11-23',NOTE_FROM:'2026-11-30',EST_FROM:'2026-08-01',SHK_GOAL:5,FILL_GOAL:25,NOTE_MID:90};
// Compléments 1/jour démarrés d'office (27/11, Adrien : « zinc à partir de lundi et huile aussi », « D3 à partir de lundi 30 aussi »).
// Les autres (lait Alpro, collagène) démarrent quand Adrien touche « Reçu » (DB.profile.suppl[k] = date).
var SUPPL_FROM={zinc:'2026-12-14',vitd:'2026-11-30'}; // zinc : 30/11 → 14/12 (13/12, Adrien) // 29/11 : « huile oméga 3 » retirée (malentendu : l'huile d'Adrien = sa D3)
var SUPPL_EARLY={vitd:true}; // reçue le 29/11 : se coche avant son lundi de départ, sans compter
// 13/12 (Adrien) : le zinc compte dès le lundi 14/12 (« cette semaine ça comptait pas ») ; lait Alpro et collagène (donc le
// Shaker) ne comptent qu'à partir du lundi 04/01/2027, début de la sèche (« j'ai marqué le collagène reçu, mais pas encore
// testé : ça compte à partir du 4 janvier comme le reste ») — même s'ils sont « Reçu » avant.
// 15/12 (Adrien) : le collagène démarre dès la semaine du 14/12 (« j'en ai pris hier ») ; le lait Alpro reste au 04/01,
// donc le Shaker (lait + collagène) reste hors note jusqu'au 04/01.
// 21/12 (Adrien : « je l'ai reçu, active-le ») : le lait Alpro compte dès le lundi 21/12 (avant : 04/01) → Shaker actif aussi.
var SUPPL_MIN={zinc:'2026-12-14',lait:'2026-12-21',colla:'2026-12-14'};
// 21/12 (Adrien : « pour l'instant il faut en faire au moins 3 fois par semaine ») : lait plein à 3/7.
var SUPPL_GOAL={lait:3};
// 13/12 (Adrien) : kiwi et D3 = objectif ATTEINT dès 5/7 (affichés /7) ; zinc reste à 7/7. Hors de toute note.
var SUPPL_OK5={kiwi:true,vitd:true,zinc:true,colla:true,skinM:true,skinS:true}; // 20/12 (Adrien) : zinc, collagène, skincare atteints dès 5/7
// 20/12 (Adrien : « le vert me dissuade, ça donne l'impression que c'est bon, plus besoin de remplir ») : dans Objectifs, le VERT
// (barre et chiffre) ne s'allume qu'au maximum possible — 7/7, dents 14/14, plats maison 12/12, taie et course 1/1. La NOTE ne change
// pas : elle reste pleine dès supplOkAt (5/7, dents 10, plats maison 10).
var OBJ_FULL={maison:12,dents:14};
function objFullAt(k,g){ return OBJ_FULL[k]||g; }
function supplOkAt(k,g){ return SUPPL_GOAL[k]?Math.min(g,SUPPL_GOAL[k]):k==='dents'?Math.min(g,10):SUPPL_OK5[k]?Math.min(g,Math.ceil(g*5/7)):g; }
function supplStartOf(k){ var p=DB.profile&&DB.profile.suppl, s=(p&&p[k])||SUPPL_FROM[k]||null, m=SUPPL_MIN[k]; return s&&m&&s<m?m:s; }
function supplGot(k){ var p=DB.profile&&DB.profile.suppl; return !!((p&&p[k])||SUPPL_FROM[k]); }
function supplOn(k,d){ var s=supplStartOf(k); return !!s&&s<=d; }
// 27/11 (Adrien) : le Shaker est DÉSACTIVÉ tant que le lait Alpro et le collagène ne sont pas là (« pas avant 2 semaines ») :
// pas de +, et hors note. Il compte dans la note à partir de la 1re semaine qui démarre avec les deux activés.
function shakerOnDay(d){ return supplOn('lait',d)&&supplOn('colla',d); }
function shakerOnWeek(ws){ return shakerOnDay(ws); }
function creaGain(g){ g=Math.max(0,Number(g)||0); return 1.4*Math.min(g,5)+1.0*Math.min(Math.max(g-5,0),5); }
function creaClamp(r){ return Math.max(0,Math.min(100,r)); }
function creaDose(d){
  var e=DB.nutrition&&DB.nutrition[d];
  if(e&&e.crea!=null) return Math.max(0,Number(e.crea)||0);
  return d<CREA.LEGACY_TO?creaLegacyDose(d,e):0;
}
// Avant la semaine du 23/11 : on ne connaît que le NOMBRE de prises de la semaine (ancien compteur, 5 g chacune).
// 29/11 (Adrien : « la semaine du 16/11 je n'ai pas fait 7/7 ») : le chiffre qui fait foi est celui qu'Adrien a
// VALIDÉ dans le bilan de la semaine (noteGrav.shk, déclaré) — le compteur brut divergeait (02/11 : 5 au lieu de 7 ;
// 09/11 : 3 au lieu de 5 ; 16/11 : 7 au lieu de 6). Les prises sont placées du lundi au dimanche (pas d'heure connue).
function creaLegacyDose(d,e){
  var ws=rankMonday(d), g=typeof noteGravOf==='function'?noteGravOf(ws):null;
  if(g&&g.declared&&g.shk!=null&&!isNaN(+g.shk)){
    var i=Math.round((new Date(d+'T12:00:00')-new Date(ws+'T12:00:00'))/86400000);
    return i<Math.max(0,Math.min(7,+g.shk))?5:0;
  }
  return e&&e.shaker?5:0;
}
function creaStartOf(){ var s=DB.profile&&DB.profile.creaStart; return s&&/^\d{4}-\d{2}-\d{2}$/.test(s.date||'')&&s.pct!=null&&!isNaN(+s.pct)?{date:s.date,pct:creaClamp(+s.pct),set:true}:{date:CREA.EST_FROM,pct:0,set:false}; }
// Série jour par jour jusqu'à aujourd'hui : m[d] = réserve à 0 h, e[d] = en fin de journée (dose du jour comprise)
function creaSeries(){
  var s=creaStartOf(), t=todayStr(), r=s.pct, m={}, e={};
  for(var d=s.date; d<=t; d=rankAddDays(d,1)){ m[d]=r; r=creaClamp(r-CREA.LOSS+creaGain(creaDose(d))); e[d]=r; }
  return {start:s,m:m,e:e};
}
function creaAt(d){ var S=creaSeries(); return S.e[d]!=null?S.e[d]:null; }
function creaColor(p){ return p>=CREA.FULL?'ok':p>=CREA.ORANGE?'mid':'low'; }
// Projection : sans prise → jours avant de passer sous 95 % ; à 5 g/jour (net +4) → jours pour atteindre 95 %
function creaProj(p){
  if(p>=CREA.FULL) return {kind:'drop',days:Math.floor((p-CREA.FULL)/CREA.LOSS)+1};
  return {kind:'fill',days:Math.ceil((CREA.FULL-p)/(creaGain(5)-CREA.LOSS)),days10:Math.ceil((CREA.FULL-p)/(creaGain(10)-CREA.LOSS))};
}
// Conseil du jour (jamais plus de 10 g) : ≥ 2 jours sans prise → 10 g aujourd'hui ; sous 95 % → 2 × 5 g jusqu'à 95 %
function creaAdvice(){
  var t=todayStr(), S=creaSeries(), p=S.e[t], g=creaDose(t);
  var gap=creaDose(rankAddDays(t,-1))===0&&creaDose(rankAddDays(t,-2))===0;
  if(g>=10) return {k:'done',t:'2 prises aujourd’hui : c’est le maximum utile.'};
  if(gap) return {k:'gap',t:'2 jours sans prise : 2 prises aujourd’hui (matin + soir).'};
  if(S.m[t]!=null&&S.m[t]<CREA.FULL) return {k:'fill',t:'Sous 95 % : 2 prises par jour (matin + soir) pour la remonter plus vite.'};
  return {k:'keep',t:g>=5?'Prise du jour faite : la jauge reste pleine.':'1 prise aujourd’hui garde la jauge pleine.'};
}
// Semaine : mode fixé le LUNDI 0 h (≥ 95 % → Plein, sinon Remplissage : affichage et conseils seulement) ; note créatine /2.
// 07/12 (Adrien) : la note se lit sur la JAUGE RÉELLE du dimanche soir — ≥ 95 % → 2 · 90-94 % → 1 · < 90 % → 0 (% arrondi
// comme à l'écran). Le gel ne protège plus la créatine (avant : la perte des jours gelés était effacée pour la note →
// « 100 % » affiché alors que la jauge était à 89 %). Semaine en cours : valeurs à ce jour (provisoire).
function creaWeek(ws){
  var S=creaSeries(), t=todayStr(), st=S.start, first=ws, mon0=S.m[ws];
  // Point de départ réglé en cours de semaine : la semaine démarre ce jour-là, à cette valeur (objectif au prorata)
  if(mon0==null&&st.date>ws&&st.date<=rankAddDays(ws,6)){ first=st.date; mon0=st.pct; }
  if(mon0==null) return null;
  // 27/11 (Adrien) : le départ de la semaine devient définitif une fois le bilan de la semaine précédente validé et gravé :
  // on reprend sa réserve du dimanche soir (des corrections plus anciennes ne changent plus le mode ni le départ).
  var gp=first===ws&&typeof noteGravOf==='function'?noteGravOf(rankAddDays(ws,-7)):null;
  if(gp&&gp.crea&&gp.crea.done&&gp.crea.sun!=null) mon0=gp.crea.sun;
  var r=mon0, frozen=0, counted=0, last=null;
  for(var d=first; d<=rankAddDays(ws,6)&&d<=t; d=rankAddDays(d,1)){
    var fz=typeof rankInPause==='function'&&rankInPause(d); if(fz) frozen++; counted++;
    r=creaClamp(r-CREA.LOSS+creaGain(creaDose(d))); last=d; }
  if(!last) last=first;
  var span=7-Math.round((new Date(first+'T12:00:00')-new Date(ws+'T12:00:00'))/86400000);
  var sun=S.e[last]!=null?S.e[last]:r, mode=mon0>=CREA.FULL?'plein':'remp', gain=r-mon0, target=CREA.FILL_GOAL*Math.max(0,span-frozen)/7, pts, ok;
  var rr=Math.round(r); ok=rr>=CREA.FULL; pts=ok?2:rr>=CREA.NOTE_MID?1:0;
  var r1=function(x){ return Math.round(x*10)/10; };
  return {mode:mode,mon:r1(mon0),sun:r1(sun),noteSun:r1(r),gain:r1(gain),target:r1(target),frozen:frozen,ok:ok,pts:Math.min(2,Math.round(pts*100)/100),done:last===rankAddDays(ws,6),from:first};
}
// Jours de la semaine avec au moins 5 g (ligne « Créatine /7 », note de la semaine du 23/11)
function creaDaysWeek(ws){ var t=todayStr(), n=0; for(var i=0;i<7;i++){ var d=rankAddDays(ws,i); if(d<=t&&creaDose(d)>=5) n++; } return n; }
// Conversion de la semaine du 23/11 (27/11, Adrien : « il y a 2 × 5 cette semaine en créatine, shaker désactivé ») :
// les jours « shaker » (ancien compteur créatine, remplis lun→mar) deviennent 5 g de créatine, le Shaker revient à 0,
// les 5 g ajoutés automatiquement par un shaker cette semaine-là sont retirés (déjà comptés dans ces jours).
// Idempotent (le Shaker est désactivé : plus aucun jour « shaker » ne peut réapparaître cette semaine) : relancé au
// démarrage et à chaque rendu du Bilan, pour couvrir aussi un état rechargé depuis le cloud.
function creaFixWeek1123(){
  var ws=CREA.LEGACY_TO, ch=0;
  for(var i=0;i<7;i++){ var d=rankAddDays(ws,i), e=DB.nutrition&&DB.nutrition[d]; if(!e) continue;
    if(e.creaAuto){ e.crea=Math.max(0,(Number(e.crea)||0)-(e.creaAuto===1?5:Number(e.creaAuto)||0)); delete e.creaAuto; if(!e.crea) delete e.crea; ch++; }
    if(e.shaker){ e.shaker=false; if(e.crea==null) e.crea=5; ch++; }
    if(ch) pruneNutriDay(d); }
  if(ch) saveDB();
  return ch;
}
// Saisie : tap = 0 → 5 → 10 → 0 g pour aujourd'hui (ou un jour passé, depuis la feuille « Créatine »)
function creaSetDay(d,g){
  var e=ensureNutriDay(d); e.crea=Math.max(0,Math.min(10,Number(g)||0)); delete e.creaAuto;
  if(Array.isArray(e.creaT)){ e.creaT=e.creaT.slice(0,Math.round(e.crea/5)); if(!e.creaT.length) delete e.creaT; }
  pruneNutriDay(d); saveDB(); renderBilanWeekNut();
}
function creaTapToday(){ var t=creaNowDay(), g=creaDose(t); creaSetDay(t,g>=10?0:g>=5?10:5); }
// ── 29/11 (Adrien) : la créatine se compte en PRISES de 5 g ─────────────────────────────────────────────
// « + » = 1 prise (5 g) aujourd'hui, avec l'heure (e.creaT, ms) ; 10 g un jour = 2 prises. Compteur de la semaine =
// nombre de prises (20 g dans la semaine = 4/7). Toucher le chiffre = retirer la dernière prise. Plafond 4 prises / jour
// (au-delà de 2 par jour, la réserve ne monte plus de toute façon).
var CREA_PRISE=5, CREA_PRISES_MAX_DAY=4;
function creaPrises(d){ return Math.round(creaDose(d)/CREA_PRISE); }
function creaPrisesWeek(ws){ var t=todayStr(), n=0; for(var i=0;i<7;i++){ var d=rankAddDays(ws,i); if(d<=t) n+=creaPrises(d); } return n; }
function creaTimesOf(d){ var e=DB.nutrition&&DB.nutrition[d]; return (e&&Array.isArray(e.creaT)?e.creaT:[]).slice(); }
// 29/11 (Adrien : « à 1 h ou 2 h du mat, c'est comme le jour d'avant, je ne dors pas encore ») : avant 5 h, une prise
// compte pour la veille. L'heure n'est gardée que pour une prise notée sur le moment (pas une correction après coup).
var CREA_NIGHT_H=5;
function creaNowDay(){ var t=todayStr(); return new Date().getHours()<CREA_NIGHT_H?rankAddDays(t,-1):t; }
function creaAddPrise(d){
  var g=creaDose(d); if(g>=CREA_PRISE*CREA_PRISES_MAX_DAY) return false;
  var e=ensureNutriDay(d); e.crea=g+CREA_PRISE;
  if(d===creaNowDay()){ if(!Array.isArray(e.creaT)) e.creaT=[]; e.creaT.push(Date.now()); }
  pruneNutriDay(d); saveDB(); renderBilanWeekNut(); return true;
}
function creaRemovePrise(d){
  var g=creaDose(d); if(g<=0) return false;
  var e=ensureNutriDay(d); e.crea=Math.max(0,g-CREA_PRISE);
  if(Array.isArray(e.creaT)&&e.creaT.length>Math.round(e.crea/CREA_PRISE)){ e.creaT.pop(); }
  if(Array.isArray(e.creaT)&&!e.creaT.length) delete e.creaT;
  var a=creaAutoOf(e); if(a>e.crea){ if(e.crea>0) e.creaAuto=e.crea; else delete e.creaAuto; }
  pruneNutriDay(d); saveDB(); renderBilanWeekNut(); return true;
}
// Dernier jour de la semaine (jusqu'à aujourd'hui) qui a une prise — c'est lui que « −1 » retire
function creaLastPriseDay(ws){ var t=creaNowDay()>todayStr()?creaNowDay():todayStr(); for(var i=6;i>=0;i--){ var d=rankAddDays(ws,i); if(d<=t&&creaDose(d)>0) return d; } return null; }
// 26/12 (Adrien : « ces semaines, il faut pas les noter ») : semaines des fêtes HORS NOTE (lundis). Rien n'est gravé, la note vaut
// null, elles ne comptent ni dans la moyenne du mois ni dans les semaines ratées ; les données (séances, kcal, nuits) restent suivies.
var NOTE_OFF_WEEKS=['2026-12-21','2026-12-28'];
function noteOff(ws){ return NOTE_OFF_WEEKS.indexOf(ws)>=0; }
function noteWeekClosed(ws){ return Date.now()>=new Date(rankAddDays(ws,6)+'T20:00:00').getTime(); }
function noteRefreshAt(){ try{ return Number(localStorage.getItem('massup_refreshAt'))||0; }catch(e){ return 0; } }
function noteCanGrave(ws){
  if(typeof _cloudPullOk==='undefined'||!_cloudPullOk) return false;
  if(typeof SAISON!=='undefined'&&SAISON.previewAt(ws)) return false; // aperçu de la Sèche : rien ne se grave (04/11)
  if(noteOff(ws)) return false; // semaine hors note (26/12)
  if(ws<NOTE_V5_START) return true; // anciennes semaines : stables, gravées dès que le cloud est chargé
  if(Date.now()<new Date(rankAddDays(ws,7)+'T05:00:00').getTime()) return false; // à partir du lundi matin
  // 27/11 (Adrien : « corriger la note si au bilan j'ajoute un objectif ») : dès la semaine du 30/11, la note se grave
  // APRÈS la validation du bilan de la semaine (ses corrections comptent). Filet : gravée quand même le mercredi suivant.
  if(ws>=CREA.NOTE_FROM&&!(DB.rank&&DB.rank.weekly&&DB.rank.weekly[ws])&&Date.now()<new Date(rankAddDays(ws,9)+'T00:00:00').getTime()) return false;
  // ↻ après le dimanche 20 h (après lundi 0 h + nuit du dimanche dès la semaine du 23/11) et Yazio relu après ce ↻
  return wrDataReady(ws);
}
// Gravure valable : pour une semaine v5, seule une gravure v5 compte (une gravure d'un autre barème est ignorée)
function noteGravValid(ws,g){
  if(!g||g.note==null||noteOff(ws)) return false; // hors note : même gravée par une version pas à jour, elle est ignorée
  if(ws>=NOTE_V5_START&&g.v!==5) return false;
  if(ws>=NOTE_REGRADE_FROM&&ws<'2026-11-02'&&g.rgv!==2) return false; // gravée avant la regravure du 03/11
  if(ws>=WR_MORNING_FROM&&ws<'2026-11-23'&&g.wkv!==2) return false; // 23/11 (accord d'Adrien) : semaine du 16/11 regravée une fois (dimanche + nuit du dimanche)
  if(ws>=GEL_PRORATA_FROM&&g.gelv!==2) return false; // 07/12 (Adrien) : gel = Salle au prorata + créatine sur la jauge réelle → semaine du 30/11 regravée une fois
  if(ws>=ASSID_SOFT_START&&ws<'2026-11-09'&&g.asv!==2) return false; // 09/11 (Adrien : « depuis la semaine dernière ») : semaine du 02/11 gravée avec l'ancienne assiduité → regravée une fois
  return true;
}
function noteGravOf(ws){
  var g=DB.noteGrav&&DB.noteGrav[ws];
  return noteGravValid(ws,g)?g:null;
}
// ── REGRAVURE du 03/11 (accord explicite d'Adrien dans le chat : « tu peux changer la note de la semaine dernière
// aussi… avec le nouveau système ») : les séances depuis le lundi 26/10 sont re-notées avec le barème du 03/11
// (asSetQualityV4 durci, voir FS_FEEL_Q) ; l'ancienne note est gardée dans live.note20Prev. Une seule fois par
// séance (live.n20v = 6). Les semaines ≥ 26/10 se regravent ensuite (rgv 2). Rien avant le 26/10 ne bouge.
var NOTE_REGRADE_FROM='2026-10-26';
// Fourchettes telles qu'elles étaient le 03/11 : changer une fourchette aujourd'hui ne doit jamais re-juger une séance d'avant (17/12)
var RANGE_0311={chestpress_v:[8,10],leg_ext:[10,12],pecdeck:[10,12],face_pull:[12,15],triceps_corde:[10,12],curl_incline_neutre:[8,10],leg_press:[10,12],dev_incline:[8,10],tirage_vert:[8,10]};
function noteRegrade(){
  var n=0;
  (DB.logs||[]).forEach(function(l){
    if(!l||!l.live||l.date<NOTE_REGRADE_FROM||l.live.n20v>=6||l.live.note20==null||!l.live.exos) return;
    // Séances d'avant le barème « une seule charge » (28/10) : jugées elles aussi avec la fourchette (REP_RANGE) et le plan
    // S1 OK · S2-S3 DUR · dernière à l'échec — c'est « le nouveau système » demandé (ex. pec deck 27/10 : échec aux 4 séries).
    l.live.exos.forEach(function(x){
      var R=RANGE_0311[x.key]?{r:RANGE_0311[x.key]}:REP_RANGE[x.key];
      if(x&&!x.rHi&&R&&!exoIsCardio(x.key)){ x.rHiPrev=null; x.repsPrev=x.reps; x.reps=R.r[0]; x.rHi=R.r[1]; }
    });
    var nv=asNote20From(l.live.exos);
    l.live.note20Prev=l.live.note20; l.live.note20=nv; l.live.n20v=6; n++;
  });
  if(n) saveDB();
  return n;
}
// Re-notation « manque de temps » (04/11, demande Adrien : « fais-le, comme ça c'est fait ») : les séances PASSÉES
// déclarées « manque de temps » (et les abdos passés avant le 07/12) reçoivent l'exemption du 03/11. Seul l'ÉCART dû à
// l'exemption s'ajoute à la note gravée (les séances de septembre gardent leur barème d'époque). Une fois par séance
// (live.n20x = 1), ancienne note dans live.note20Prev. Les semaines déjà gravées ne bougent pas.
// Durées gonflées (04/11, audit des bilans) : avant l'horodatage des séries, la durée = ouverture → enregistrement ;
// l'app restée ouverte donnait 250 ou 322 min. Une séance de plus de 3 h sans séries horodatées perd sa durée
// (valeur gardée dans durationRaw). Depuis, asElapsedMin mesure de la 1re à la dernière série.
function fixLongDurations(){
  var n=0;
  (DB.logs||[]).forEach(function(l){
    if(!l||!(l.duration_min>180)||l.durationRaw!=null) return;
    var hasT=l.live&&(l.live.exos||[]).some(function(x){ return (x.sets||[]).some(function(st){ return st.t; }); });
    if(hasT) return;
    l.durationRaw=l.duration_min; l.duration_min=null; n++;
  });
  if(n) saveDB();
  return n;
}
// 11/11 (Adrien : « pourquoi 20 alors que j'ai perdu plein de points ? le bilan dit 18 ») : une séance enregistrée
// depuis le 04/11 a DÉJÀ ses exemptions dans sa note (asGlobalScore) mais n'avait pas n20x → au boot suivant,
// cette re-notation ajoutait l'exemption une 2e fois (09/11 : 18 → 20). Désormais n20x=1 à l'enregistrement,
// et jamais de re-notation d'une séance du 04/11 ou après (appareil resté sur l'ancien code).
var NOTE_EXEMPT_SAVE_FROM='2026-11-04';
function noteRegradeTemps(){
  var n=0, ch=0;
  (DB.logs||[]).forEach(function(l){
    if(l&&l.live&&!l.live.n20x&&l.date>=NOTE_EXEMPT_SAVE_FROM&&l.live.n20v>=6){ l.live.n20x=1; n++; return; }
    if(!l||!l.live||l.live.n20x||l.live.note20==null||!l.live.exos||!liveNotedExos(l.live.exos).length) return;
    var ctx=l.live.context||null;
    if(ctx==='temps') l.live.exos.forEach(function(x){ var d=(x.sets||[]).length; if(d>0&&d<(x.n||3)) x.tc=true; });
    var plain=l.live.exos.map(function(x){ var c=Object.assign({},x); delete c.tc; return c; });
    var delta=asNote20From(l.live.exos,ctx,l.date)-asNote20From(plain,null,'9999-12-31');
    if(delta>0){ if(l.live.note20Prev==null) l.live.note20Prev=l.live.note20; l.live.note20=Math.min(20,l.live.note20+delta); ch++; }
    l.live.n20x=1; n++;
  });
  if(n) saveDB();
  return ch;
}
// Réparation unique (11/11) des notes gonflées par le double ajout : la note gravée à l'enregistrement revient
// (09/11 : 20 → 18) ; 03/11 : 19 → 18 (14 + 4 de l'exemption « manque de temps », valeur du 04/11 au journal).
// Ancienne valeur gardée dans live.note20Dbl. Semaine du 02/11 déjà gravée : 14,5 dans les deux cas (inchangée).
function noteFixDouble(){
  if(!DB.profile) DB.profile={};
  if(DB.profile.noteFix1111) return 0;
  var n=0;
  (DB.logs||[]).forEach(function(l){
    var v=l&&l.live; if(!v||v.note20==null||v.note20Prev==null) return;
    if(l.date>=NOTE_EXEMPT_SAVE_FROM&&v.n20v>=6&&v.note20>v.note20Prev){ v.note20Dbl=v.note20; v.note20=v.note20Prev; delete v.note20Prev; n++; }
    else if(String(l.id)==='1793702789954'&&v.note20===19&&v.note20Prev===14){ v.note20Dbl=19; v.note20=18; n++; }
  });
  DB.profile.noteFix1111=true;
  saveDB();
  return n;
}
// ── RE-NOTATION v6 du 19/12 (demande explicite d'Adrien : « depuis la première séance du système ok / dur / échec, mets à jour
// toutes les notes en recalculant tout ») : chaque séance notée depuis le 28/10 passe au barème v6 (x.qv=6, voir asSetQualityV4) ;
// l'ancienne note reste dans live.note20V5. Les notes de SEMAINE déjà gravées (26/10 → 07/12) gardent tout sauf la Qualité
// (moyenne des /20 ÷ 4), recalculée → note de semaine ajustée, ancienne gardée dans notePrevV5 (q6=1). Une seule fois.
var NOTE_V6_FROM='2026-10-28', MAISON_NOTE_FROM='2026-12-21';
// 20/12 (Adrien : « ok valide, on enlève le malus des pas, départ demain ») : barème v7 dès la semaine du 21/12 (bilanNoteWeekV5)
var NOTE_V7_FROM='2026-12-14'; // 20/12 (soir, Adrien : « je veux que ça compte dès cette semaine, là maintenant ») : 21/12 → 14/12
var OBJDAY_FROM='2026-12-17'; // 1er jour où l'app note le jour exact d'un objectif (DB.objDay) : avant, le brossage n'a pas de jour
// Skincare : jours possibles de la semaine depuis la réception des gels (DB.profile.suppl.gels) — soir dès ce jour-là, matin dès le
// lendemain. Le point plein = min(5, jours possibles) : la semaine du 14/12 (gels reçus le 17) = 4 soirs et 3 matins.
function skinPossible(ws,k){
  var g=DB.profile&&DB.profile.suppl&&DB.profile.suppl.gels, n=0; if(!g) return 7;
  var from=k==='skinM'?rankAddDays(g,1):g;
  for(var i=0;i<7;i++){ if(rankAddDays(ws,i)>=from) n++; }
  return n;
}
// Brossage : jours de la semaine (passés, ou aujourd'hui s'il est déjà noté) avec au moins 1 brossage, d'après DB.objDay
function dentsWeek(ws){
  var t=creaNowDay(), closed=noteWeekClosed(ws), days=0, seen=0;
  for(var i=0;i<7;i++){ var d=rankAddDays(ws,i); if(d>t) break; if(d<OBJDAY_FROM) continue; var n=objDayAt('dents',d); if(d===t&&!closed&&!n) continue; seen++; if(n>=1) days++; }
  return {n:nutWeekCount('dents',ws),days:days,seen:seen,miss:seen-days};
}
// 20/12 : pré-fatigue (asPfApply, app-4) posée sur les séances déjà enregistrées depuis PF_FROM (le PUSH du 20/12) pour que leur
// bilan l'affiche. La note /20 gravée ne bouge pas (le 20/12 : 17 avant comme après — l'élévation à 3,9/5 plafonne à 17).
function notePfSeed(){
  var n=0;
  (DB.logs||[]).forEach(function(l){
    if(!l||!l.live||!l.live.exos||l.live.pfv||(l.date||'')<PF_FROM) return;
    asPfApply(l.live.exos,l.date); l.live.pfv=1; n++;
  });
  if(n) saveDB();
  return n;
}
function noteRegradeV6(){
  var n=0, w=0;
  (DB.logs||[]).forEach(function(l){
    if(!l||!l.live||!l.live.exos||l.live.note20==null||l.date<NOTE_V6_FROM||(l.sessions||[]).indexOf('sm')>=0) return;
    var todo=l.live.exos.filter(function(x){ return x&&x.rHi&&x.qv==null&&!exoIsCardio(x.key); }); if(!todo.length) return;
    todo.forEach(function(x){ x.qv=QV; });
    var nv=asNote20From(l.live.exos,l.live.context||null,l.date);
    if(l.live.note20V5==null) l.live.note20V5=l.live.note20;
    l.live.note20=nv; n++;
  });
  Object.keys(DB.noteGrav||{}).forEach(function(ws){
    var g=DB.noteGrav[ws]; if(!g||g.q6||g.v!==5||ws<'2026-10-26'||ws>'2026-12-13'||!noteGravValid(ws,g)||g.salleOff||!g.pil) return;
    var we=rankAddDays(ws,6), notes=(DB.logs||[]).filter(function(l){ return l.date>=ws&&l.date<=we; }).map(liveLogNote20).filter(function(x){ return x!=null; });
    var P=g.pil.find(function(p){ return p.k==='salle'; }), c=P&&P.c&&P.c[1]; if(!c||!notes.length){ g.q6=1; return; }
    var avg=notes.reduce(function(a,b){ return a+b; },0)/notes.length, q=Math.round(Math.min(5,avg/4)*10)/10;
    var raw0=g.pil.reduce(function(a,p){ return a+(p.p||0); },0), mal=(g.malus||[]).reduce(function(a,m){ return a+m.p; },0), mx=g.maxRaw||20;
    var est0=Math.max(0,Math.min(20,Math.round((raw0*20/mx-mal)*2)/2)), est1=Math.max(0,Math.min(20,Math.round(((raw0-c[2]+q)*20/mx-mal)*2)/2));
    g.notePrevV5=g.note; g.note=Math.max(0,Math.min(20,g.note+(est1-est0))); // l'écart du barème seul, appliqué à la note gravée
    c[1]='moy. '+String(Math.round(avg*10)/10).replace('.',',')+'/20'; c[2]=q; P.p=Math.round(P.c.reduce(function(a,x){ return a+x[2]; },0)*10)/10; g.avg=avg; g.q6=1; w++;
  });
  if(n||w) saveDB();
  return {seances:n,semaines:w};
}
function bilanNoteWeek(ws){
  var g=noteGravOf(ws);
  if(g) return g;
  var B=ws>=NOTE_V5_START?bilanNoteWeekV5(ws):bilanNoteWeekCalc(ws);
  if(noteOff(ws)){ B.off=1; B.note=null; B.malus=[]; return B; }
  if(noteWeekClosed(ws)&&noteCanGrave(ws)){
    if(!DB.noteGrav) DB.noteGrav={};
    var copy=JSON.parse(JSON.stringify(B)); copy.graved=1; copy.at=Date.now(); copy.rgv=2; copy.asv=2; copy.wkv=2;
    var old=DB.noteGrav[ws]; if(old&&old.note!=null&&old.note!==copy.note) copy.notePrev=old.note; // ancienne note gardée (regravure)
    DB.noteGrav[ws]=copy; saveDB();
    return copy;
  }
  return B;
}
function bilanNoteWeekV5(ws){
  var we=rankAddDays(ws,6), t=todayStr(), r1=function(x){ return Math.round(x*10)/10; };
  var logs=(DB.logs||[]).filter(function(l){ return l.date>=ws&&l.date<=we; });
  var ans=DB.rank&&DB.rank.weekly&&DB.rank.weekly[ws];
  // Salle /10
  var vS=weekValue(logs), goal=gelWeekGoal(ws), salleOn=goal>0; // 07/12 : semaine entièrement gelée → Salle hors note
  // 19/12 (Adrien : « 3 séances + 2 routines maison = tous les points ; la maison vaut 0,5, mais je dois viser 4 séances à la salle »),
  // dès la semaine du 21/12 : une routine maison faite (≥ 2 exos avec ≥ 2 séries) = 0,5 séance d'assiduité, au plus 1 séance compensée.
  var home=ws>=MAISON_NOTE_FROM?logs.filter(function(l){ return (l.sessions||[]).indexOf('sm')>=0&&l.live&&(l.live.exos||[]).filter(function(x){ return (x.sets||[]).length>=2; }).length>=2; }).length:0;
  var homeB=Math.min(1,0.5*home,Math.max(0,goal-vS)), v=vS+homeB;
  var pts=[[0,0],[goal-2,1],[goal-1,ws>=ASSID_SOFT_START?3.5:2.5],[goal,5]], pA=0;
  if(v>=goal) pA=5; else for(var i=1;i<pts.length;i++){ if(v<=pts[i][0]){ var a=pts[i-1],b=pts[i]; pA=v<=a[0]?a[1]:a[1]+(b[1]-a[1])*(v-a[0])/(b[0]-a[0]); break; } }
  pA=Math.max(0,pA);
  var notes=logs.map(liveLogNote20).filter(function(n){ return n!=null; });
  var avg=notes.length?notes.reduce(function(s,n){ return s+n; },0)/notes.length:null;
  var pQ=avg!=null?Math.min(5,avg/4):0;
  // Nutrition /6 (Yazio) — seuils de la SAISON (04/11) : masse ≥ 2 600 kcal · ≥ 135 g P ; Sèche 2 100-2 600 kcal (le déficit) · ≥ 150 g P
  var SZ=(typeof SAISON!=='undefined')?SAISON.cfg(ws):null, NZ=SZ?SZ.note:{kcalLo:NOTE_V5.kcalDay,kcalHi:null,protDay:NOTE_V5.protDay};
  var kd=0, pd=0;
  for(var d=0;d<7;d++){ var day=rankAddDays(ws,d); if(day>t) break;
    var k=typeof INTAKE!=='undefined'?INTAKE.val(day,'kcal'):null, p=typeof INTAKE!=='undefined'?INTAKE.val(day,'prot'):null;
    if(SZ?SAISON.kcalOk(day,k):k!=null&&k>=NZ.kcalLo) kd++; /* objectif de CE jour (17/12) */ if(p!=null&&p>=NZ.protDay) pd++; }
  var shk=ans?(ans.shaker||0):shakerWeekDays(ws);
  // 26/11 : dès la semaine du 30/11, Créatine /2 (réservoir, creaWeek) + Shaker /1 (objectif 5). Semaine du 23/11
  // (en cours au lancement) : ancien barème, mais un jour de créatine saisi en grammes compte comme avant (avec ou sans shaker).
  // 27/11 : semaine du 23/11 (transition, ancien barème) → « Créatine /1 » = jours avec ≥ 5 g saisis (le Shaker y est converti).
  // Dès le 30/11 : Shaker /1 seulement s'il est activé (lait + collagène) au lundi ; créatine /2 seulement s'il y a une réserve.
  var creaOn=ws>=CREA.NOTE_FROM, cw=creaOn?creaWeek(ws):null, shkOn=creaOn&&shakerOnWeek(ws);
  if(!creaOn&&ws>=CREA.LEGACY_TO) shk=creaPrisesWeek(ws); // 29/11 : en PRISES de 5 g (20 g = 4/7), plus en jours
  var pK=kd/7*3, pP=pd/7*2, pS=creaOn?(shkOn?Math.min(1,shk/CREA.SHK_GOAL):0):Math.min(1,shk/7), pC=cw?cw.pts:0;
  // Activité /4
  var stepMax=(ws>=STEPS_HALF_FROM&&ws<STEPS_FULL_START)?1:2;
  var pSteps=typeof STEPS!=='undefined'?STEPS.weekPts(ws,stepMax):null, sw=typeof STEPS!=='undefined'?STEPS.week(ws):null;
  var run=ans?(ans.run||0):Math.max(nutWeekCount('run',ws),runWeekAuto(ws));
  var nights=0; for(var n=0;n<7;n++){ var nk=wrNightKey(ws,n), e=(DB.sleepLog||{})[nk], m=e&&typeof SLEEP!=='undefined'?SLEEP._duration(e.bed,e.wake):null; if(m!=null&&m>=NOTE_V5.sleepMin) nights++; }
  var pR=run>=1?1:0, pN=nights/7;
  // Malus
  var malus=[];
  // −0,5 par jour < 1 000 pas : seulement dès la semaine du 04/01 (07/12 → 04/01 le 09/11), comme la course
  if(ws>=STEPS_MALUS_START&&typeof STEPS!=='undefined'){ for(var s=0;s<7;s++){ var sd=rankAddDays(ws,s); if(sd>=t) break; var sv=STEPS.stepsOf(sd);
    if(sv!=null&&sv<1000) malus.push({l:new Date(sd+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})+' · '+Math.round(sv).toLocaleString('fr-FR')+' pas',p:0.5}); } }
  var runOn=ws>=RUN_NOTE_START, runMiss=runOn&&run<1;
  if(noteWeekClosed(ws)&&!(DB.bodyWeight||[]).some(function(b){ return b.date>=ws&&b.date<=we; })) malus.push({l:'Aucune pesée dans la semaine',p:0.5});
  var mal=malus.reduce(function(a,m){ return a+m.p; },0);
  if(!salleOn){ pA=0; pQ=0; }
  var maxRaw=(salleOn?10:0)+5+(creaOn?(cw?2:0)+(shkOn?1:0):1)+stepMax+1+(runOn?1:0), raw=pA+pQ+pK+pP+pS+pC+(pSteps||0)+pN+(runOn?pR:0), tot=raw*20/maxRaw;
  var nf1=function(x){ return String(Math.round(x)).replace('.',','); };
  if(ws>=NOTE_V7_FROM){
    // v7 (20/12, Adrien) : Salle /10 · kcal /3 · prot. /2 · créatine /2 (jauge) · plats maison /1 (obj. 10) · compléments /1 (D3, zinc,
    // collagène : chacun plein à 5/7) · brossage /1 (≥ 1 par jour ET 10 dans la semaine ; un des deux = 0,5) · skincare /1 (matin 0,5 + soir 0,5,
    // plein à 5/7) · nuits ≥ 7 h /1 (plein à 5/7 : 2 soirs de marge) · course /1. Pas hors note, plus de malus de pas, plus de point Shaker.
    var maison=nutWeekCount('maison',ws), pM=Math.min(1,maison/10);
    var SUP=[['vitd','D3'],['zinc','zinc'],['colla','collagène'],['lait','lait']].filter(function(x){ return supplOn(x[0],ws); }).map(function(x){ return x.concat([nutWeekCount(x[0],ws)]); });
    var pSup=SUP.length?SUP.reduce(function(a,x){ return a+Math.min(1,x[2]/(SUPPL_GOAL[x[0]]||5)); },0)/SUP.length:0; // lait : plein à 3 (21/12)
    var DW=dentsWeek(ws), allD=DW.miss===0, ten=DW.n>=10, pD=allD&&ten?1:allD||ten?0.5:0;
    var sM=nutWeekCount('skinM',ws), sS=nutWeekCount('skinS',ws), gM=Math.max(1,Math.min(5,skinPossible(ws,'skinM'))), gS=Math.max(1,Math.min(5,skinPossible(ws,'skinS'))), pSk=0.5*Math.min(1,sM/gM)+0.5*Math.min(1,sS/gS);
    var pN7=Math.min(1,nights/5);
    var mal7=malus.filter(function(m){ return !/pas$/.test(m.l); }), mt7=mal7.reduce(function(a,m){ return a+m.p; },0);
    var max7=(salleOn?10:0)+5+(cw?2:0)+1+(SUP.length?1:0)+1+1+1+1, raw7=pA+pQ+pK+pP+pC+pM+pSup+pD+pSk+pN7+pR;
    var creaL7=!cw?'pas de donnée':'jauge '+(cw.done?'dim. ':'à ce jour ')+nf1(cw.noteSun)+' %';
    var pil7=[
      salleOn?{k:'salle',i:'🏋️',l:'Salle',m:10,c:[['Assiduité',fmtSeances(vS)+(homeB?' + '+home+' maison':'')+'/'+goal+' séances',pA,5],['Qualité',avg!=null?'moy. '+String(r1(avg)).replace('.',',')+'/20':'pas de note',pQ,5]]}
        :{k:'salle',i:'❄️',l:'Salle · semaine gelée',m:0,off:1,c:[]},
      {k:'nut',i:'🍽️',l:'Nutrition',m:5+(cw?2:0)+1+(SUP.length?1:0),c:[[SZ&&SAISON.stab(we)?'Jours à l’objectif kcal':NZ.kcalHi!=null?'Jours dans le déficit ('+NZ.kcalLo.toLocaleString('fr-FR')+'-'+NZ.kcalHi.toLocaleString('fr-FR')+' kcal)':'Jours ≥ '+NZ.kcalLo.toLocaleString('fr-FR')+' kcal',kd+'/7',pK,3],['Jours ≥ '+NZ.protDay+' g de protéines',pd+'/7',pP,2]]
        .concat(cw?[['Créatine',creaL7,pC,2]]:[]).concat([['Plats maison',maison+'/10',pM,1]]).concat(SUP.length?[['Compléments',SUP.map(function(x){ return x[1]+' '+x[2]+'/'+(SUPPL_GOAL[x[0]]||7); }).join(' · ')+' (5/7 = plein'+(SUP.some(function(x){ return SUPPL_GOAL[x[0]]; })?', lait 3':'')+')',pSup,1]]:[])},
      {k:'soin',i:'🧖',l:'Soin',m:2,c:[['Brossage',DW.n+'/14 · '+(DW.miss?DW.miss+' jour'+(DW.miss>1?'s':'')+' sans':'chaque jour'),pD,1],['Skincare',gM<5||gS<5?'matin '+Math.min(sM,gM)+'/'+gM+' · soir '+Math.min(sS,gS)+'/'+gS:'matin '+sM+'/7 · soir '+sS+'/7',pSk,1]]},
      {k:'act',i:'🌙',l:'Récup & course',m:2,c:[['Nuits ≥ 7 h',nights+'/7 (5 = plein)',pN7,1],['Course',(run>=1?1:0)+'/1',pR,1]]}
    ];
    pil7.forEach(function(P){ P.c=P.c.map(function(c){ return [c[0],c[1],r1(c[2]),c[3]]; }); P.p=r1(P.c.reduce(function(a,c){ return a+c[2]; },0)); });
    return {v:5,b:7,sz:SZ?SZ.id:'masse',note:Math.max(0,Math.min(20,Math.round((raw7*20/max7-mt7)*2)/2)),pil:pil7,malus:mal7,scaled:1,maxRaw:max7,gelv:2,salleOff:salleOn?0:1,
      salle:vS,home:home,homeB:homeB,goal:goal,avg:avg,stepAvg:sw?sw.avg:null,shk:shk,run:run,maison:maison,dents:DW,skin:[sM,sS],sup:SUP,
      kcalDays:kd,protDays:pd,nights:nights,crea:cw,shkOn:false,blood:0,runReq:runOn,runMiss:runMiss,declared:!!ans};
  }
  var creaLbl=!cw?'pas de donnée':'jauge '+(cw.done?'dim. ':'à ce jour ')+nf1(cw.noteSun)+' %';
  var pil=[
    salleOn?{k:'salle',i:'🏋️',l:'Salle',m:10,c:[['Assiduité',fmtSeances(vS)+(homeB?' + '+home+' maison':'')+'/'+goal+' séances',pA,5],['Qualité',avg!=null?'moy. '+String(r1(avg)).replace('.',',')+'/20':'pas de note',pQ,5]]}
      :{k:'salle',i:'❄️',l:'Salle · semaine gelée',m:0,off:1,c:[]},
    {k:'nut',i:'🍽️',l:'Nutrition',m:creaOn?5+(cw?2:0)+(shkOn?1:0):6,c:[[SZ&&SAISON.stab(we)?'Jours à l’objectif kcal':NZ.kcalHi!=null?'Jours dans le déficit ('+NZ.kcalLo.toLocaleString('fr-FR')+'-'+NZ.kcalHi.toLocaleString('fr-FR')+' kcal)':'Jours ≥ '+NZ.kcalLo.toLocaleString('fr-FR')+' kcal',kd+'/7',pK,3],['Jours ≥ '+NZ.protDay+' g de protéines',pd+'/7',pP,2]].concat(creaOn?(cw?[['Créatine',creaLbl,pC,2]]:[]).concat(shkOn?[['Shaker',shk+'/'+CREA.SHK_GOAL,pS,1]]:[]):[['Créatine',shk+'/7',pS,1]])},
    {k:'act',i:'👟',l:'Activité',m:stepMax+1+(runOn?1:0),c:[['Pas',sw&&sw.sum?Math.round(sw.sum).toLocaleString('fr-FR')+'/50 000':'non renseignés',pSteps||0,stepMax],['Nuits ≥ 7 h',nights+'/7',pN,1]].concat(runOn?[['Course',(run>=1?1:0)+'/1',pR,1]]:[])}
  ];
  pil.forEach(function(P){ P.c=P.c.map(function(c){ return [c[0],c[1],r1(c[2]),c[3]]; }); P.p=r1(P.c.reduce(function(a,c){ return a+c[2]; },0)); });
  return {v:5,sz:SZ?SZ.id:'masse',note:Math.max(0,Math.min(20,Math.round((tot-mal)*2)/2)),pil:pil,malus:malus,scaled:maxRaw<20?1:0,maxRaw:maxRaw,gelv:2,salleOff:salleOn?0:1,
    salle:vS,home:home,homeB:homeB,goal:goal,avg:avg,stepAvg:sw?sw.avg:null,shk:shk,run:run,maison:ans?(ans.maison||0):nutWeekCount('maison',ws),
    kcalDays:kd,protDays:pd,nights:nights,crea:cw,shkOn:shkOn,blood:malus.filter(function(m){ return /pas$/.test(m.l); }).length,runReq:runOn,runMiss:runMiss,declared:!!ans};
}
// Détail commun à toutes les versions (écran « pourquoi j'ai X ») : 3 piliers + malus
function noteWeekDetail(B){
  if(B.v===5) return {pil:B.pil,malus:B.malus};
  var r=function(x){ return x==null?0:x; };
  if(B.v===3) return {pil:[
      {i:'🏋️',l:'Salle',m:12,p:r(B.pA)+r(B.pE),c:[['Assiduité',fmtSeances(B.salle)+'/'+B.goal+' séances',r(B.pA),6],['Exécution',B.avg!=null?'moy. '+String(Math.round(B.avg*10)/10).replace('.',',')+'/20':'pas de LiveUp',r(B.pE),6]]},
      {i:'🍽️',l:'Nutrition',m:6,p:r(B.pS)+r(B.pM)+r(B.pR),c:[['Créatine',B.shk+'/7',r(B.pS),3],['Plats maison',B.maison+'/14',r(B.pM),2],['Courir',B.run+'/1',r(B.pR),1]]},
      {i:'👟',l:'Pas',m:2,p:r(B.pP),c:[['Pas',B.stepAvg!=null?'moy. '+Math.round(B.stepAvg).toLocaleString('fr-FR')+' / j':'non renseignés',r(B.pP),2]]}],
    malus:(B.blood?[{l:B.blood+' journée'+(B.blood>1?'s':'')+' sous 1 000 pas',p:B.blood*0.5}]:[]).concat(B.runMiss?[{l:'Course obligatoire non faite',p:1}]:[])};
  return {pil:[
      {i:'🏋️',l:'Salle',m:14,p:r(B.pA)+r(B.pE),c:[['Assiduité',fmtSeances(B.salle)+'/'+B.goal+' séances',r(B.pA),7],['Exécution',B.avg!=null?'moy. '+String(Math.round(B.avg*10)/10).replace('.',',')+'/20':'pas de LiveUp',r(B.pE),7]]},
      {i:'🍽️',l:'Nutrition',m:3,p:r(B.pN),c:[['Petit-déj + shaker',B.pdj+' · '+B.shk,r(B.pN),3]]},
      {i:'👟',l:'Pas',m:3,p:r(B.pP),c:[['Pas',B.stepAvg!=null?'moy. '+Math.round(B.stepAvg).toLocaleString('fr-FR')+' / j':'non renseignés',r(B.pP),3]]}],malus:[]};
}
// Note du mois = moyenne des notes des semaines qui DÉMARRENT dans le mois (arrondi 0,5)
function bilanNoteMonth(mk){
  var mStart=mk+'-01', mEnd=mrMonthEnd(mk);
  var ws=rankMonday(mStart); if(ws<mStart) ws=rankAddDays(ws,7);
  var notes=[],salle=0;
  while(ws<=mEnd){
    var B=bilanNoteWeek(ws);
    if(!B.off) notes.push(B.note);
    salle+=B.salle;
    ws=rankAddDays(ws,7);
  }
  if(!notes.length) return null;
  return {note:Math.round(notes.reduce(function(a,b){return a+b;},0)/notes.length*2)/2,
    weeks:notes.length,salle:salle};
}
// Section « Notes /20 » v2 (15/08 soir, retour Adrien « c'est boring ») : bandeau SAISON 2 ·
// PRISE DE MASSE, la semaine en cours en HÉROS coloré, les 2 précédentes + le dernier mois en
// lignes, et une flèche pour déplier les semaines plus anciennes en compact.
// Échelle couleurs (sa règle) : ≥18 gold · 14-17 bleu MASSUP · 11-13 vert · 8-10 orange · <8 rouge.
var _bnMore=false;
function bnToggleMore(){ _bnMore=!_bnMore; renderBilanNotes(); }
function renderBilanNotes(){
  if(!document.getElementById('bilanNotes')){ try{ BILAN.render(); }catch(e){} return; } // page Bilan v6 (bilan.js)
  var el=document.getElementById('bilanNotes'); if(!el) return;
  var today=todayStr();
  var curWs=rankMonday(today);
  var season=rankCurrentSeason();
  function noteHtml(n){ return '<span class="bn-note '+note20Cls(n)+'">'+String(n).replace('.',',')+'<small>/20</small></span>'; }
  function row(lbl,det,n,click,compact){
    return '<div class="bn-row'+(compact?' compact':'')+'" onclick="'+click+'">'
      +'<span class="bn-lbl">'+lbl+'</span><span class="bn-detail">'+det+'</span>'+noteHtml(n)+'</div>';
  }
  // ── Héros : la semaine en cours ──
  var B0=bilanNoteWeek(curWs);
  var c0=note20Cls(B0.note);
  var h='<div class="bn-card bn-v2">';
  h+='<div class="bn-season"><span class="bn-season-t">'+(typeof SAISON!=='undefined'?SAISON.cfg(today).banner:'PRISE DE MASSE')+'</span></div>';
  h+='<div class="bn-hero" onclick="wrOpen(\''+curWs+'\',true)">'
    +'<div class="bn-hero-note '+c0+'"><span class="bn-hero-v">'+String(B0.note).replace('.',',')+'</span><span class="bn-hero-sur">/20</span></div>'
    +'<div class="bn-hero-side"><span class="bn-hero-lbl">Cette semaine</span>'
    +'<span class="bn-hero-det">'+fmtSeances(B0.salle)+'/'+B0.goal+' s&#xE9;ances'+(B0.avg!=null?' &#xB7; ex&#xE9;c. '+String(Math.round(B0.avg*10)/10).replace('.',',')+'/20':'')+(B0.stepAvg!=null?' &#xB7; &#x1F45F; '+String(Math.round(B0.stepAvg/100)/10).replace('.',',')+'k':'')+'</span>'
    +'<span class="bn-hero-bar"><i class="'+c0+'" style="width:'+Math.max(4,Math.min(100,B0.note/20*100))+'%"></i></span></div>'
    +'<span class="bn-hero-arr">&#x203A;</span></div>';
  // ── Les 2 semaines précédentes ──
  for(var i=1;i<=2;i++){
    var ws=rankAddDays(curWs,-7*i);
    var B=bilanNoteWeek(ws);
    if(!B.salle&&B.v!==5) continue; // 07/12 : dès la v5, une semaine sans séance (ex. gelée) a une note → affichée
    h+=row('Sem. du '+formatDateShort(ws),B.salleOff?'&#x2744; semaine gel&#xE9;e':fmtSeances(B.salle)+'/'+B.goal+' s&#xE9;ances'+(B.avg!=null?' &#xB7; ex&#xE9;c. '+String(Math.round(B.avg*10)/10).replace('.',',')+'/20':''),B.note,'wrOpen(\''+ws+'\',true)');
  }
  // ── Le dernier mois fermé ──
  var pm=new Date(parseInt(today.slice(0,4),10),parseInt(today.slice(5,7),10)-2,1);
  var pmk=pm.getFullYear()+'-'+String(pm.getMonth()+1).padStart(2,'0');
  var M=bilanNoteMonth(pmk);
  if(M&&M.salle){
    h+='<div class="bn-sep">Dernier mois</div>';
    h+=row(mrMonthLabel(pmk),M.salle+' s&#xE9;ances',M.note,'mrOpen(\''+pmk+'\',true)');
  }
  // ── Flèche : les semaines plus anciennes, en compact ──
  var older='';
  for(var j=3;j<=9;j++){
    var ws2=rankAddDays(curWs,-7*j);
    if(ws2<season.start) break;
    var B2=bilanNoteWeek(ws2);
    if(!B2.salle&&B2.v!==5) continue;
    older+=row(formatDateShort(ws2),B2.salleOff?'&#x2744; gel&#xE9;e':fmtSeances(B2.salle)+'/'+B2.goal,B2.note,'wrOpen(\''+ws2+'\',true)',true);
  }
  if(older){
    h+='<button class="bn-more" onclick="bnToggleMore()">'+(_bnMore?'&#x25BE; Masquer les anciennes semaines':'&#x25B8; Toutes les semaines de la saison')+'</button>';
    if(_bnMore) h+='<div class="bn-older">'+older+'</div>';
  }
  h+='</div>';
  el.innerHTML=h;
}
// v2 (02/08) : bilan en SLIDES animées qui te parlent — intro → séances → exécution → muscles →
// nutrition/poids (déclaration) → verdict (récap À LA FIN). Compteurs animés [data-cu].
function wrOpen(weekStart,replay){
  var prev=(DB.rank&&DB.rank.weekly&&DB.rank.weekly[weekStart])||null;
  // Préremplissage depuis les coches quotidiennes de la semaine concernée (à confirmer/corriger)
  var tp=nutWeekCount('petit_dej',weekStart), ts=shakerWeekDays(weekStart);
  var tc=Math.max(nutWeekCount('cardio',weekStart),cardioWeekAuto(weekStart));
  var tm=nutWeekCount('maison',weekStart), tr=Math.max(nutWeekCount('run',weekStart),runWeekAuto(weekStart));
  var v3=nutObjectives(weekStart).v===3;
  WR={week:weekStart,we:rankAddDays(weekStart,6),idx:0,replay:!!replay,saved:!!prev,v3:v3,
      pdj:prev?prev.pdj:(tp>0?tp:null),shaker:prev?prev.shaker:(ts>0?ts:null),
      cardio:prev?(prev.cardio||0):tc,
      maison:prev?(prev.maison!=null?prev.maison:null):(tm>0?tm:null),
      run:prev?(prev.run||0):tr,
      tracked:!prev&&(tp>0||ts>0||tm>0)};
  // v5 (16/11) : plus de questionnaire bloquant — la créatine et les plats maison sont préremplis par tes « + »
  // de la semaine (à corriger sur la page Nutrition), la course sur la page Pas & sommeil.
  WR.v5=weekStart>=NOTE_V5_START;
  if(WR.v5){ if(WR.shaker==null) WR.shaker=ts; if(WR.maison==null) WR.maison=tm; if(WR.run==null) WR.run=tr; }
  try{ WR.A=wrAnalyze(weekStart); }catch(e){ WR.A=null; console.warn('[MASSUP] wrAnalyze:',e); }
  document.getElementById('wrOverlay').classList.add('open');
  document.body.style.overflow='hidden';
  wrRender();
}
function wrReplay(weekStart){ closeSeasonModal(); wrOpen(weekStart,true); }
function wrClose(){
  WR=null;
  document.getElementById('wrOverlay').classList.remove('open');
  document.body.style.overflow='';
  try{ renderSante(); }catch(e){}
}
function wrSetCount(field,v){ WR[field]=v; wrRender(); }
// 17/12 (Adrien) : après le verdict, l'animation « Ton cap de la semaine » (cap.js) enchaîne sur la semaine qui commence
function wrToCap(){ var ws=WR&&WR.week; wrClose(); if(ws&&typeof CAP!=='undefined') CAP.open(rankAddDays(ws,7)); }
function wrMissing(){ if(WR.v5) return false; return WR.v3?(WR.maison===null||WR.shaker===null):(WR.pdj===null||WR.shaker===null); }
function wrSubmit(){
  if(wrMissing()){ showToast('R&#xE9;ponds aux deux questions !'); return; }
  if(!DB.rank) DB.rank={pauses:[]};
  if(!DB.rank.weekly) DB.rank.weekly={};
  DB.rank.weekly[WR.week]=WR.v3?{v:3,maison:WR.maison,shaker:WR.shaker,run:WR.run||0}
    :{pdj:WR.pdj,shaker:WR.shaker,cardio:WR.cardio||0};
  saveDB();
  WR.saved=true;
  try{ WR.A=wrAnalyze(WR.week); }catch(e){}
  wrGoto(6);
}
var _wrDir='fwd';
function wrGoto(i){ _wrDir=i<WR.idx?'back':'fwd'; WR.idx=Math.max(0,Math.min(6,i)); wrRender(); }
// Toute l'analyse de la semaine, calculée UNE fois à l'ouverture
function wrAnalyze(ws){
  var we=rankAddDays(ws,6);
  var seasonOf=rankSeasonOf(ws)||rankCurrentSeason();
  var comp=rankCompute(seasonOf);
  var w=comp.weeks.find(function(x){return x.start===ws;})||null;
  var logs=(DB.logs||[]).filter(function(l){return l.date>=ws&&l.date<=we;})
    .sort(function(a,b){return a.date.localeCompare(b.date)||((a.time||'').localeCompare(b.time||''));});
  var salle=logs.filter(rankLogIsSalle);
  var v=w?w.v:rankWeekValue(logs);
  var frozen=gelDaysInWeek(ws);      // ❄ jours gelés (26/08) → objectif au prorata, message dédié
  var goal=gelWeekGoal(ws);
  var seancePts=0;
  logs.forEach(function(l){ try{ seancePts+=rankSeanceRP(l).total; }catch(e){} });
  // Détail par séance : type dominant, note /20, pts
  var det=salle.map(function(l){
    var type=null;
    (l.sessions||[]).forEach(function(sid){
      if(type) return;
      if(sid.indexOf('exo:')===0){ var inf=findExoIndex(sid.slice(4)); if(inf) type=inf.seance.t; return; }
      if(sid.indexOf('autre:')===0||sid==='sb'||sid==='sm'){ type='maison'; return; }
      var sd=DATA.find(function(x){return x.id===sid;}); if(sd) type=sd.t;
    });
    var note=liveLogNote20(l); // note FIGÉE de la séance (15/08)
    var pts=0; try{ pts=rankSeanceRP(l).total; }catch(e){}
    return {date:l.date,type:type||'maison',note:note,pts:pts,live:!!l.live};
  });
  var best=null,worst=null;
  det.forEach(function(d){
    if(!best||d.pts>best.pts) best=d;
    if(d.note!==null&&(!worst||d.note<worst.note)) worst=d;
  });
  var notes=det.filter(function(d){return d.note!==null;}).map(function(d){return d.note;});
  var avgNote=notes.length?Math.round(notes.reduce(function(a,b){return a+b;},0)/notes.length*10)/10:null;
  // Erreurs récurrentes + points positifs (PR, séries bonus) sur les séances live
  var errs={},prs=[],bonusSeries=0,tonnage=0;
  // Jours étirés de la semaine : espace Détente (DB.dz) + legacy live.stretch — jours DISTINCTS
  var _stDays={};
  for(var _sd=0;_sd<7;_sd++){ var _dd=rankAddDays(ws,_sd); if(DB.dz&&DB.dz[_dd]&&DB.dz[_dd].stretch) _stDays[_dd]=true; }
  salle.forEach(function(l){ if(l.live&&l.live.stretch) _stDays[l.date]=true; });
  var stretchCt=Object.keys(_stDays).length;
  salle.forEach(function(l){
    if(!l.live) return;
    (l.live.exos||[]).forEach(function(x){
      var sets=x.sets||[],n=x.n||3;
      var sf=sets.slice(0,n).filter(function(s){return setSoftFail(s,x.reps);}).length;
      var hf=sets.slice(0,n).filter(function(s){return setHardFail(s,x.reps);}).length;
      // Système du 28/10 : un échec en série 1 ou 2 est l'erreur suivie (pas prêt de monter)
      var ef=x.rHi?fsBlockFails(x,sets):0;
      if(sf||hf||ef){
        if(!errs[x.key]) errs[x.key]={soft:0,hard:0,early:0};
        errs[x.key].lo=x.reps; errs[x.key].unite=x.unite||''; // 03/11 : la cible et l'unité de l'exo tel qu'il a été fait
        errs[x.key].soft+=sf; errs[x.key].hard+=hf; errs[x.key].early=(errs[x.key].early||0)+ef;
      }
      if(sets.length>n) bonusSeries+=sets.length-n;
      if(/kg/.test(x.unite||'')&&!asIsInverse(x.key)) sets.forEach(function(s){ tonnage+=(s.w!=null?s.w:x.w||0)*s.reps; });
    });
    try{ rankSeanceRP(l).events.forEach(function(ev){ if(ev.label.indexOf('PR appliqu')>=0) prs.push(ev.label.replace('PR appliqué : ','')); }); }catch(e){}
  });
  // 03/11 (audit) : un PR par exo (le dernier), jamais « → 0 kg » (série d'essai)
  var _prBy={}; prs.forEach(function(p){ var n=p.split(' → ')[0]; if(!/→ 0 /.test(p)) _prBy[n]=p; }); prs=Object.keys(_prBy).map(function(n){ return _prBy[n]; });
  // 16/08 soir (retour Adrien : « les erreurs ne m'aident pas ») : chaque erreur embarque la
  // cible de reps et la charge de référence → le message devient un PLAN chiffré, pas un constat.
  var topErrs=Object.keys(errs).map(function(k){
    var e=errs[k];
    var inf=findExoIndex(k);
    var reps=null; try{ if(inf) reps=asParseSerie(inf.exo).reps; }catch(e2){}
    if(REP_RANGE[k]&&inf&&!inf.exo.repTarget) reps=REP_RANGE[k].r[0]; // bas de fourchette (28/10)
    if(e.lo) reps=e.lo; // 03/11 (audit) : la cible réellement suivie en séance (élévations 15, pas 8)
    var isKg=/kg/.test(e.unite||'kg'), wNow=null; try{ if(isKg) wNow=weightAtDate(k,we); }catch(e3){} // pas de « kg » sur un exo en reps
    return {key:k,name:getExoName(k),soft:e.soft,hard:e.hard,early:e.early||0,tot:e.soft+e.hard+(e.early||0),reps:reps,w:wNow,u:e.unite||'kg'};
  }).sort(function(a,b){return b.tot-a.tot;}).filter(function(e){return e.tot>=2;}).slice(0,3);
  // Volume par muscle + délaissés (<6 = à peine touché) + sous la fenêtre (<12)
  var vol=muscleVolume(ws,we);
  var neglected=RADAR_GROUPS.map(function(g){return g.label;}).filter(function(lb){return (vol[lb]||0)<6;});
  var underWin=RADAR_GROUPS.map(function(g){return g.label;}).filter(function(lb){var v0=vol[lb]||0;return v0>=6&&v0<volBlueMin(lb);});
  // Semaine précédente (comparaison)
  var pws=rankAddDays(ws,-7);
  var prevLogs=(DB.logs||[]).filter(function(l){return l.date>=pws&&l.date<ws;});
  var prevPts=0; prevLogs.forEach(function(l){ try{ prevPts+=rankSeanceRP(l).total; }catch(e){} });
  var prevV=rankWeekValue(prevLogs);
  // Poids de corps
  var bw=(DB.bodyWeight||[]).slice().sort(function(a,b){return a.date.localeCompare(b.date);});
  var bwEnd=null,bwPrev=null;
  bw.forEach(function(b){ if(b.date<=we) bwEnd=b; if(b.date<ws) bwPrev=b; });
  var bwDelta=(bwEnd&&bwPrev&&bwEnd.date>=ws)?Math.round((bwEnd.weight_kg-bwPrev.weight_kg)*10)/10:null;
  return {ws:ws,we:we,w:w,comp:comp,logs:logs,salle:salle,v:v,goal:goal,seancePts:seancePts,det:det,
    best:best,worst:worst,avgNote:avgNote,topErrs:topErrs,prs:prs,bonusSeries:bonusSeries,
    stretchCt:stretchCt,tonnage:Math.round(tonnage),vol:vol,neglected:neglected,underWin:underWin,
    prevPts:prevPts,prevV:prevV,bwDelta:bwDelta,bwEnd:bwEnd,frozen:frozen};
}
// Banque de messages du bilan hebdo (règles simples sur v / streak / nutrition / decay)
function wrMessages(w,comp,weekLogs,decayWeek){
  var msgs=[];
  var v=w?w.v:0;
  // ❄ Mode gel (26/08) : jours gelés → objectif au prorata ; semaine (quasi) entièrement gelée → aucun jugement d'assiduité
  var _fz=(WR&&WR.A&&WR.A.frozen)||0;
  if(_fz>=2) msgs.push(gelWeekMsg(_fz,(WR.A.goal!=null?WR.A.goal:getWeekGoal()),gelWeekType(WR.week)));
  if(_fz>=5){ /* semaine quasi entièrement gelée : le message gel suffit */ }
  else if(v>=5) msgs.push(asPick(['&#x1F451; CINQ s&#xE9;ances. Semaine l&#xE9;gendaire &#x2014; c\'est rare, savoure.','&#x1F451; 5 s&#xE9;ances&#x202F;: tu as sur-d&#xE9;livr&#xE9;. Attention quand m&#xEA;me &#xE0; la r&#xE9;cup&#xE9;ration.']));
  else if(v>=4) msgs.push(asPick(['&#x2705; Objectif 4/4 atteint &#x2014; c\'est exactement ce rythme qui construit la masse.','&#x2705; 4 s&#xE9;ances&#x202F;: le contrat est rempli, ni plus ni moins. Solide.']));
  else if(v>=3) msgs.push(asPick(['&#x1F44D; 3 s&#xE9;ances &#x2014; le minimum est assur&#xE9;. La 4e la semaine prochaine&#x202F;?','&#x1F44D; Minimum tenu (3). Pas de perte, pas de bonus&#x202F;: la cible reste 4.']));
  else if(v>=2) msgs.push(FEATURE_RANK
    ?asPick(['&#x26A0;&#xFE0F; 2 s&#xE9;ances &#x2014; semaine rat&#xE9;e c&#xF4;t&#xE9; rank (&#x2212;300). Une semaine, &#xE7;a se rattrape. Deux, &#xE7;a devient une habitude.','&#x26A0;&#xFE0F; Semaine &#xE0; 2&#x202F;: le muscle ne d&#xE9;sapprend pas en une semaine, mais le rank oui (&#x2212;300).'])
    :'&#x26A0;&#xFE0F; 2 s&#xE9;ances &#x2014; semaine rat&#xE9;e. Une semaine, &#xE7;a se rattrape. Deux, &#xE7;a devient une habitude.');
  else if(v>=1) msgs.push('&#x1F6A8; 1 seule s&#xE9;ance'+(FEATURE_RANK?' (&#x2212;600 RP)':'')+'. Qu\'est-ce qui a bloqu&#xE9;&#x202F;? Identifie LA cause et vire-la.');
  else msgs.push('&#x1F6A8; Semaine blanche'+(FEATURE_RANK?' (&#x2212;800 RP)':'')+'. Le plus dur c\'est de recommencer&#x202F;: programme ta prochaine s&#xE9;ance MAINTENANT.');
  if(w&&w.streak>=2) msgs.push('&#x1F525; Streak de '+w.streak+' semaines &#xE0; 4+'+(FEATURE_RANK?' &#x2014; bonus +'+RANK_ECO.streak[Math.min(w.streak,RANK_ECO.streak.length-1)]+' pts. Chaque semaine de plus paye plus.':' &#x2014; c\'est la r&#xE9;gularit&#xE9; qui construit, pas les coups d\'&#xE9;clat.'));
  // Nutrition (objectifs v2 depuis le 10/08 : pdj 5 · créatine 5)
  var _on=nutObjectives(WR.week);
  if(WR.v3){
    if(WR.shaker>=7) msgs.push('&#x1F964; Cr&#xE9;atine 7/7 &#x2014; chaque jour : la base est verrouill&#xE9;e.');
    else if(WR.shaker>=5) msgs.push('&#x1F964; Cr&#xE9;atine '+WR.shaker+'/7 &#x2014; presque. 5 g &#xE0; heure fixe (au r&#xE9;veil), s&#xE9;ance ou pas.');
    else msgs.push('&#x1F6A8; Cr&#xE9;atine '+WR.shaker+'/7 seulement &#x2014; elle ne marche que satur&#xE9;e : 5 g chaque jour, &#xE0; heure fixe.');
    if(WR.maison>=_on.maison) msgs.push('&#x1F372; '+WR.maison+'/14 plats maison &#x2014; objectif rempli : tu sais exactement ce que tu manges.');
    else if(WR.maison>=6) msgs.push('&#x1F372; '+WR.maison+'/14 plats maison (objectif '+_on.maison+') &#x2014; un batch le dimanche r&#xE8;gle la moiti&#xE9; de la semaine.');
    else msgs.push('&#x1F6A8; '+WR.maison+'/14 plats maison &#x2014; trop de livraison : moins de prot&#xE9;ines, plus de sel. Un batch cooking dimanche, et 2 plats maison par jour d&#xE8;s lundi.');
    if((WR.run||0)>=1) msgs.push('&#x1F3C3; '+WR.run+' sortie'+(WR.run>1?'s':'')+' course &#x2014; la base cardio de la s&#xE8;che se construit maintenant.');
    else msgs.push('&#x1F3C3; Pas de course cette semaine &#x2014; 20-25 min faciles suffisent pour habituer tes tendons avant janvier.');
  }
  else if(WR.pdj>=7) msgs.push('&#x1F31F; 7/7 petits-d&#xE9;j&#x202F;: LE levier n&#xB0;1 de ta prise de masse, verrouill&#xE9;.'+(FEATURE_RANK?' +'+(7*RANK_ECO.pdjRP+RANK_ECO.pdjPerfect)+' pts.':''));
  else if(WR.pdj>=_on.pdj) msgs.push('&#x1F373; '+WR.pdj+'/7 petits-d&#xE9;j &#x2014; objectif '+_on.pdj+' rempli. C\'est TA priorit&#xE9; nutrition&#x202F;: chaque jour de plus paie.');
  else if(WR.pdj>=_on.pdj-1) msgs.push('&#x1F373; '+WR.pdj+'/7 petits-d&#xE9;j &#x2014; &#xE0; un jour de l\'objectif de '+_on.pdj+'. Rappel&#x202F;: sauter le petit-d&#xE9;j = quasi impossible de manger assez sur la journ&#xE9;e.');
  else msgs.push('&#x1F6A8; '+WR.pdj+'/7 petits-d&#xE9;j &#x2014; c\'est LE maillon faible de ta semaine (objectif '+_on.pdj+' minimum). Pr&#xE9;pare-le la veille s\'il le faut.');
  if(WR.v3){}
  else if(_on.shk>=5){
    if(WR.shaker>=_on.shk) msgs.push('&#x1F9EA; '+WR.shaker+'/7 jours de cr&#xE9;atine &#x2014; objectif '+_on.shk+' rempli. Sa seule condition d\'efficacit&#xE9;, c\'est la constance&#x202F;: gagn&#xE9;.');
    else if(WR.shaker>=3) msgs.push('&#x1F9EA; '+WR.shaker+'/7 jours de cr&#xE9;atine (objectif '+_on.shk+') &#x2014; la cr&#xE9;atine ne marche que satur&#xE9;e&#x202F;: m&#xEA;me heure chaque jour, s&#xE9;ance ou pas.');
    else msgs.push('&#x1F6A8; '+WR.shaker+'/7 jours de cr&#xE9;atine seulement &#x2014; en dessous de 5, la saturation retombe et elle ne sert &#xE0; rien. Cale-la sur un rituel fixe (petit-d&#xE9;j).');
  } else {
    if(WR.shaker>=6) msgs.push('&#x1F964; '+WR.shaker+' shakers &#x2014; les prot&#xE9;ines suivent, impeccable.');
    else if(WR.shaker>=2) msgs.push('&#x1F964; '+WR.shaker+' shakers &#x2014; objectif 2 rempli, les prot&#xE9;ines de base sont l&#xE0;.');
    else msgs.push('&#x1F964; '+WR.shaker+' shaker'+(WR.shaker>1?'s':'')+' seulement (objectif 2) &#x2014; le moyen le moins cher de tenir tes prot&#xE9;ines. Cale-le apr&#xE8;s s&#xE9;ance.');
  }
  if(WR.A&&WR.A.stretchCt>=2) msgs.push('&#x1F9D8; '+WR.A.stretchCt+' jour'+(WR.A.stretchCt>1?'s':'')+' d\'&#xE9;tirements &#x2014;'+(FEATURE_RANK?' +'+(Math.min(WR.A.stretchCt,RANK_ECO.stretchCap)*RANK_ECO.stretchPts)+' pts.':'')+' ta posture se construit l&#xE0;.');
  if(FEATURE_RANK&&decayWeek<0) msgs.push('&#x1F4C9; '+Math.abs(decayWeek)+' pts perdus en p&#xE9;nalit&#xE9; cette semaine (jours off cons&#xE9;cutifs). Un jour de sport, m&#xEA;me l&#xE9;ger, g&#xE8;le le compteur.');
  // Meilleure séance de la semaine (aux points si rank actif — sinon elle est déjà donnée à la note en slide 1)
  if(FEATURE_RANK){
    var best=null,bestRp=0;
    weekLogs.forEach(function(l){ try{ var r=rankSeanceRP(l).total; if(r>bestRp){bestRp=r;best=l;} }catch(e){} });
    if(best&&bestRp>0) msgs.push('&#x1F3C6; Meilleure s&#xE9;ance&#x202F;: '+formatDateFr(best.date)+' (+'+bestRp.toLocaleString('fr-FR')+' pts).');
  }
  return msgs;
}
var WR_TYPE_ICO={push:'&#x1F4AA;',pull:'&#x1F3CB;',pull2:'&#x1F3CB;',legs:'&#x1F9B5;',maison:'&#x1F3E0;'};
// v3 (02/08 soir) : contenu CENTRÉ verticalement (wr-inner), chiffres XXL, entrées échelonnées
// (15/08 soir, retour Adrien : les bilans hebdo/mensuel restent COMPLETS — analyse, best séance,
// conseils. Seuls les RP/pts du rank sont débranchés via FEATURE_RANK ; le verdict = la note /20.)
// ── LA consigne de la semaine (03/11, plan étape 5 : « 1 consigne, pas 10 retours ») ──
// Une seule phrase, la plus importante, dans cet ordre : un muscle sous la fenêtre 3 semaines de suite → l'erreur
// d'exécution la plus fréquente → une séance manquante → la nutrition (Yazio) → sinon « même plan ».
function wrConsigne(ws,A){
  var under=RADAR_GROUPS.map(function(g){ return g.label; }).filter(function(lb){
    for(var k=0;k<3;k++){ var w=rankAddDays(ws,-7*k), v=muscleVolume(w,rankAddDays(w,6))[lb]||0; if(v>=volBlueMin(lb)) return false; }
    return true;
  });
  var FIX={'Jambes':'2 s&#xE9;ries de leg press ou de hip thrust en plus &#xE0; ta s&#xE9;ance LEGS','Abdos':'2 s&#xE9;ries d\'abdos en fin de chaque s&#xE9;ance','Pecs':'2 s&#xE9;ries de chest press en plus au PUSH','Dos':'2 s&#xE9;ries de rowing en plus au PULL','&#xC9;paules':'2 s&#xE9;ries d\'&#xE9;l&#xE9;vations lat&#xE9;rales en plus','Biceps':'2 s&#xE9;ries de curl en plus au PULL','Triceps':'2 s&#xE9;ries de triceps en plus au PUSH'};
  if(under.length) return '<strong>'+under.join(' et ')+'</strong> sous '+volBlueMin(under[0])+' s&#xE9;ries 3 semaines de suite&#x202F;: ajoute '+(FIX[under[0]]||'2 s&#xE9;ries de ce muscle')+'.';
  var e=A.topErrs&&A.topErrs[0];
  if(e){
    if(e.early&&e.early>=e.soft&&e.early>=e.hard) return '<strong>'+e.name+'</strong>&#x202F;: S1 &#xE0; OK, S2 &#xE0; DUR, l\'&#xE9;chec seulement sur la derni&#xE8;re s&#xE9;rie ('+e.early+' &#xE9;chec'+(e.early>1?'s':'')+' trop t&#xF4;t cette semaine).';
    return '<strong>'+e.name+'</strong>&#x202F;: chaque s&#xE9;rie &#xE0; '+(e.reps||'la cible')+(e.reps?' reps':'')+' minimum, ou jusqu\'&#xE0; l\'&#xE9;chec &#x2014; pas d\'arr&#xEA;t entre les deux.';
  }
  if(A.v<A.goal) return 'Cale ta '+(Math.floor(A.v)+1)+'<sup>e</sup> s&#xE9;ance d&#xE8;s maintenant dans ton agenda&#x202F;: l\'assiduit&#xE9; vaut 5 points.';
  try{ var B=bilanNoteWeek(ws); if(B.v===5&&!B.off){ if(B.kcalDays<5) return 'Calories&#x202F;: '+B.kcalDays+'/7 jours &#xE0; l\'objectif &#x2014; vise 5 jours sur 7.'; if(B.protDays<5) return 'Prot&#xE9;ines&#x202F;: '+B.protDays+'/7 jours &#xE0; 135 g ou plus &#x2014; vise 5 jours sur 7.'; } }catch(e2){}
  return 'Rien &#xE0; corriger&#x202F;: m&#xEA;me plan, m&#xEA;mes r&#xE8;gles, et monte d&#xE8;s que le haut de fourchette passe partout.';
}
// Poids de la semaine, barèmes d'avant la v5 : classe et phrase (partagées par l'écran actuel et sa version Courant)
function wrBwInfo(A){
  var rate=A.bwDelta;
  // Fin de prise de masse (v3, 12/10) : le poids doit rester STABLE jusqu'à la sèche du 4 janvier
  // Sèche (04/11) : la zone utile est −0,35 à −0,55 kg/sem ; plateau = cardio salle, trop rapide = remonter un peu
  var _szW=typeof SAISON!=='undefined'&&SAISON.is('seche',WR.week);
  if(typeof WK!=='undefined'&&WK.stabOn(WR.week)&&A.bwEnd){ var sp=WK.stabPoids(WK.bwMean(WR.week,rankAddDays(WR.week,6))||parseFloat(A.bwEnd.weight_kg)); return {rate:rate,msg:sp.msg,cls:sp.good?'ok':'warn'}; } // stabilisation (17/12)
  var rMsg=_szW?(rate>-0.15?'&#x1F50E; Poids qui ne baisse pas &#x2014; si &#xE7;a dure 2 semaines&#x202F;: + 20 &#xE0; 30 min de cardio salle apr&#xE8;s la muscu.':
    rate>-0.35?'&#x1F642; &#xC7;a baisse, un peu lentement (zone : &#x2212;0,35 &#xE0; &#x2212;0,55 kg/sem). Les plats maison font la diff&#xE9;rence.':
    rate>=-0.55?'&#x2705; Pile dans la zone de s&#xE8;che (&#x2212;0,35 &#xE0; &#x2212;0,55 kg/sem). Continue exactement pareil.':
    rate>=-0.8?'&#x26A0; Un peu rapide &#x2014; v&#xE9;rifie tes 160 g de prot&#xE9;ines pour garder le muscle.':
    '&#x1F6A8; Trop rapide (&#x2212;0,8 kg/sem ou plus) &#x2014; remonte d\'environ 150 kcal : on veut perdre du gras, pas du muscle.')
    :WR.v3?(rate>0.3?'&#x26A0; &#xC7;a monte encore &#x2014; on est en fin de prise de masse : l\'objectif est un poids stable jusqu\'&#xE0; la s&#xE8;che du 4 janvier.':
    rate>=-0.25?'&#x2705; Poids stable &#x2014; exactement l\'objectif de fin de prise : on garde la force, on ne prend plus.':
    '&#x1F50E; Poids en baisse &#x2014; pas encore la s&#xE8;che : il manque des calories (plats maison + shaker).')
    :rate>0.55?'&#x26A0; Rythme au-dessus de la zone utile (0,25-0,4 kg/sem) &#x2014; si &#xE7;a se r&#xE9;p&#xE8;te 2-3 semaines, on enl&#xE8;ve ~200 kcal.':
    rate>=0.15?'&#x2705; Pile dans la zone de prise propre (0,25-0,4 kg/sem). Continue exactement pareil.':
    rate>=-0.2?'&#x1F50E; Poids stable &#x2014; en bulk, c\'est le signal de manger un peu PLUS.':
    '&#x1F6A8; Poids en baisse en pleine prise de masse &#x2014; l&#xE0; c\'est s&#xFB;r&#x202F;: tu ne manges pas assez.';
  return {rate:rate,msg:rMsg,cls:(_szW?(rate<=-0.35&&rate>=-0.55?'ok':'warn'):(rate>0.55?'warn':rate>=0.15?'ok':'warn'))};
}
function wrRender(){
  var body=document.getElementById('wrBody'); if(!body||!WR) return;
  if(!WR.A){ wrClose(); return; }
  WRC.week(body); // semaine.js
}

// ══════════════════════════════════════════════════
// BILAN DU MOIS (03/08) — tombe le 1er du mois, mêmes slides animées que le bilan hebdo.
// Rejouable depuis le popup saison. Rank : snapshots mensuels (DB.rank.ladderSnaps) pris
// à la 1re ouverture de l'app chaque mois → delta affiché dès que 2 mesures existent.
// ══════════════════════════════════════════════════
var MR=null;
var MR_MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function mrMonthLabel(mk){
  var m=parseInt(mk.slice(5,7),10);
  return MR_MONTHS[m-1].charAt(0).toUpperCase()+MR_MONTHS[m-1].slice(1)+' '+mk.slice(0,4);
}
function mrMonthEnd(mk){
  var d=new Date(parseInt(mk.slice(0,4),10),parseInt(mk.slice(5,7),10),0);
  return _rankFmt(d);
}
// Snapshot du rank au 1er passage de chaque mois (base des deltas « as-tu évolué en rank ? »)
function mrSnapLadder(){
  try{
    if(!DB.rank) DB.rank={pauses:[]};
    if(!DB.rank.ladderSnaps) DB.rank.ladderSnaps={};
    var mk=todayStr().slice(0,7);
    if(DB.rank.ladderSnaps[mk]==null){
      DB.rank.ladderSnaps[mk]=rankGlobalLadder().rp;
      saveDB();
    }
  }catch(e){}
}
// Le mois précédent, s'il contient au moins une séance salle et n'a pas encore été vu
function mrPendingMonth(){
  var today=todayStr();
  var prevEnd=rankAddDays(today.slice(0,8)+'01',-1);
  var mk=prevEnd.slice(0,7);
  var mStart=mk+'-01';
  var has=(DB.logs||[]).some(function(l){return l.date>=mStart&&l.date<=prevEnd&&rankLogIsSalle(l);});
  if(!has) return null;
  var seen=DB.rank&&DB.rank.monthly&&DB.rank.monthly[mk];
  return seen?null:mk;
}
function mrAnalyze(mk){
  var mStart=mk+'-01', mEnd=mrMonthEnd(mk);
  var logs=(DB.logs||[]).filter(function(l){return l.date>=mStart&&l.date<=mEnd;})
    .sort(function(a,b){return a.date.localeCompare(b.date)||((a.time||'').localeCompare(b.time||''));});
  var salle=logs.filter(rankLogIsSalle);
  // Jours étirés du mois : espace Détente (DB.dz) + legacy live.stretch — jours distincts
  var _stD={};
  Object.keys(DB.dz||{}).forEach(function(d){ if(d>=mStart&&d<=mEnd&&DB.dz[d]&&DB.dz[d].stretch) _stD[d]=true; });
  logs.forEach(function(l){ if(l.live&&l.live.stretch) _stD[l.date]=true; });
  var stretchCt=Object.keys(_stD).length;
  var pts=0,malusPts=0,prs=[],tonnage=0;
  var bestSe=null,bestNote=null,bestTon=null;
  var errs={};
  logs.forEach(function(l){
    var r=null; try{ r=rankSeanceRP(l); }catch(e){ return; }
    pts+=r.total;
    r.events.forEach(function(ev){
      if(ev.rp<0) malusPts+=ev.rp;
      if(ev.label.indexOf('PR appliqu')>=0) prs.push({label:ev.label.replace('PR appliqué : ',''),date:l.date});
    });
    if(!bestSe||r.total>bestSe.pts) bestSe={date:l.date,pts:r.total};
    if(!l.live||!(l.live.exos||[]).length) return;
    var lt=0;
    l.live.exos.forEach(function(x){
      var sets=x.sets||[],n=x.n||3;
      if(/kg/.test(x.unite||'')&&!asIsInverse(x.key)) sets.forEach(function(s){ lt+=(s.w!=null?s.w:x.w||0)*s.reps; });
      if(exoIsCardio(x.key)) return;
      var sf=sets.slice(0,n).filter(function(s){return setSoftFail(s,x.reps);}).length;
      var hf=sets.slice(0,n).filter(function(s){return setHardFail(s,x.reps);}).length;
      var ef=x.rHi?fsBlockFails(x,sets):0; // échecs en série 1 ou 2 (28/10)
      if(sf||hf||ef){ if(!errs[x.key]) errs[x.key]={soft:0,hard:0,early:0}; errs[x.key].soft+=sf; errs[x.key].hard+=hf; errs[x.key].early+=ef; }
    });
    tonnage+=lt;
    if(!bestTon||lt>bestTon.kg) bestTon={date:l.date,kg:Math.round(lt)};
    var note=liveLogNote20(l); // note FIGÉE de la séance (15/08)
    if(note!=null){
      l._mrNote=note;
      if(!bestNote||note>bestNote.note) bestNote={date:l.date,note:note};
    }
  });
  var notes=logs.map(function(l){return l._mrNote;}).filter(function(n){return n!=null;});
  var avgNote=notes.length?Math.round(notes.reduce(function(a,b){return a+b;},0)/notes.length*10)/10:null;
  var topErrs=Object.keys(errs).map(function(k){var e=errs[k];return {name:getExoName(k),soft:e.soft,hard:e.hard,early:e.early||0,tot:e.soft+e.hard+(e.early||0)};})
    .sort(function(a,b){return b.tot-a.tot;}).filter(function(e){return e.tot>=3;}).slice(0,3);
  // Évolutions / régressions des charges sur le mois (dédupliqué, inversé traction/dips)
  var ups=[],downs=[],seenK={};
  DATA.forEach(function(s){ s.exos.forEach(function(e){
    if(e.hidden||seenK[e.key]||!/kg/.test(e.unite||'')) return;
    seenK[e.key]=1;
    var arr=DB.weights[e.key]; if(!arr||!arr.length) return;
    var before=weightAtDate(e.key,rankAddDays(mStart,-1));
    var after=weightAtDate(e.key,mEnd);
    if(before==null||after==null||before===after) return;
    var d=Math.round((after-before)*10)/10;
    var prog=asIsInverse(e.key)?-d:d;
    var item={name:e.name,from:before,to:after,d:d,unite:e.unite,inv:asIsInverse(e.key)};
    if(prog>0) ups.push(item); else downs.push(item);
  });});
  // Semaines du mois (checks, streak) — depuis rankCompute de la saison du mois
  var season=rankSeasonOf(mEnd)||rankSeasonOf(mStart)||rankCurrentSeason();
  var comp=null; try{ comp=rankCompute(season); }catch(e){}
  var weeks=((comp&&comp.weeks)||[]).filter(function(w){return w.start>=rankAddDays(mStart,-6)&&w.start<=mEnd&&!w.paused;});
  var okW=weeks.filter(function(w){return w.v>=4;}).length;
  var badW=weeks.filter(function(w){return w.v!==null&&w.v<3&&!noteOff(w.start);}).length;
  var bestStreak=0; weeks.forEach(function(w){ if(w.streak>bestStreak) bestStreak=w.streak; });
  var checksPts=0; weeks.forEach(function(w){ checksPts+=w.rp+(w.nut||0); });
  // Nutrition totale du mois (déclarations hebdo, fallback coches)
  var pdj=0,shk=0,crd=0,mai=0,run=0;
  weeks.forEach(function(w){
    var ans=DB.rank&&DB.rank.weekly&&DB.rank.weekly[w.start];
    mai+=ans?(ans.maison||0):nutWeekCount('maison',w.start);
    run+=ans?(ans.run||0):Math.max(nutWeekCount('run',w.start),runWeekAuto(w.start));
    pdj+=ans?(ans.pdj||0):nutWeekCount('petit_dej',w.start);
    shk+=ans?(ans.shaker||0):shakerWeekDays(w.start);
    crd+=ans?(ans.cardio||0):Math.max(nutWeekCount('cardio',w.start),cardioWeekAuto(w.start));
  });
  // Poids de corps sur le mois
  var bw=(DB.bodyWeight||[]).slice().sort(function(a,b){return a.date.localeCompare(b.date);});
  var bwEnd=null,bwPrev=null;
  bw.forEach(function(b){ if(b.date<=mEnd) bwEnd=b; if(b.date<mStart) bwPrev=b; });
  var bwDelta=(bwEnd&&bwPrev&&bwEnd.date>=mStart)?Math.round((bwEnd.weight_kg-bwPrev.weight_kg)*10)/10:null;
  // Rank : delta de snapshots si 2 mesures encadrent le mois
  var snaps=(DB.rank&&DB.rank.ladderSnaps)||{};
  var nextMk=rankAddDays(mEnd,1).slice(0,7);
  var rankDelta=(snaps[mk]!=null&&snaps[nextMk]!=null)?snaps[nextMk]-snaps[mk]:null;
  return {mk:mk,mStart:mStart,mEnd:mEnd,logs:logs,salle:salle,pts:pts,rpTot:Math.round(pts/LADDER_ECO.seanceDiv),
    rpAvg:salle.length?Math.round(pts/salle.length/LADDER_ECO.seanceDiv):0,
    avgNote:avgNote,topErrs:topErrs,prs:prs,malusPts:malusPts,tonnage:Math.round(tonnage),
    ups:ups,downs:downs,okW:okW,badW:badW,bestStreak:bestStreak,checksPts:checksPts,
    pdj:pdj,shk:shk,crd:crd,mai:mai,run:run,bwDelta:bwDelta,bwEnd:bwEnd,rankDelta:rankDelta,stretchCt:stretchCt};
}
function mrOpen(mk,replay){
  MR={mk:mk,idx:0,replay:!!replay};
  try{ MR.A=mrAnalyze(mk); }catch(e){ MR.A=null; console.warn('[MASSUP] mrAnalyze:',e); }
  // 04/09 (retour Adrien : « j'ai appuyé sur la bulle mais elle part pas ») : avant, seen
  // n'était gravé qu'au « Terminer » de la 5e slide — sortir par « Plus tard » (ou un crash
  // d'analyse, qui rendait le tap muet) laissait la bulle à vie. Désormais OUVRIR = VU :
  // la bulle tombe au premier tap, la relecture reste dispo dans Saison › Bilans du mois.
  if(!replay){
    if(!DB.rank) DB.rank={pauses:[]};
    if(!DB.rank.monthly) DB.rank.monthly={};
    if(!DB.rank.monthly[mk]) DB.rank.monthly[mk]={seen:true};
    saveDB();
    try{ renderWeeklyRecapWidget(); }catch(e){}
  }
  if(!MR.A){ MR=null; showToast('&#x26A0; Bilan du mois indisponible (erreur d\'analyse) — dis-le &#xE0; Claude'); return; }
  document.getElementById('wrOverlay').classList.add('open');
  document.body.style.overflow='hidden';
  mrRender();
}
function mrReplay(mk){ closeSeasonModal(); mrOpen(mk,true); }
function mrClose(done){
  if(done){
    if(!DB.rank) DB.rank={pauses:[]};
    if(!DB.rank.monthly) DB.rank.monthly={};
    DB.rank.monthly[MR.mk]={seen:true};
    saveDB();
  }
  MR=null;
  document.getElementById('wrOverlay').classList.remove('open');
  document.body.style.overflow='';
  try{ renderSante(); }catch(e){}
}
var _mrDir='fwd';
function mrGoto(i){ _mrDir=i<MR.idx?'back':'fwd'; MR.idx=Math.max(0,Math.min(4,i)); mrRender(); }
// Poids du mois : classe et phrase (partagées par l'écran actuel et sa version Courant)
function mrBwInfo(A,_om){
  // Mois qui finit en stabilisation (décembre 2026) : jugé sur les pesées depuis le 17/12
  if(typeof WK!=='undefined'&&typeof SAISON!=='undefined'&&SAISON.stab(A.mEnd)){ var m=WK.bwMean(SAISON.STAB.start,A.mEnd);
    if(m!=null){ var sp=WK.stabPoids(m); return {cls:sp.good?'ok':'warn',msg:'Depuis le 17 d&#xE9;cembre : '+sp.msg.replace(/^M/,'m')}; } }
  return {cls:((typeof SAISON!=='undefined'&&SAISON.is('seche',A.mEnd))?(A.bwDelta<=-1.5&&A.bwDelta>=-2.4?'ok':'warn'):(A.bwDelta>2.2?'warn':A.bwDelta>=0.6?'ok':'warn')),
    msg:((typeof SAISON!=='undefined'&&SAISON.is('seche',A.mEnd))?(A.bwDelta>-0.6?'&#x1F50E; Le poids n\'a presque pas boug&#xE9; ce mois &#x2014; ajoute du cardio salle et serre les plats maison.':A.bwDelta>-1.5?'&#x1F642; &#xC7;a descend, un peu lentement (vise &#x2212;1,5 &#xE0; &#x2212;2,4 kg par mois).':A.bwDelta>=-2.4?'&#x2705; Mois de s&#xE8;che parfait : pile dans la zone (&#x2212;1,5 &#xE0; &#x2212;2,4 kg).':'&#x26A0; Plus de 2,4 kg perdus en un mois &#x2014; remonte un peu les calories pour garder le muscle.'):_om.v===3?(A.bwDelta>1?'&#x26A0; Plus d\'1 kg sur le mois &#x2014; en fin de prise, le poids doit rester stable jusqu\'&#xE0; la s&#xE8;che du 4 janvier.':A.bwDelta>=-1?'&#x2705; Poids stable &#x2014; la fin de prise se passe comme pr&#xE9;vu : la force monte, le poids ne bouge plus.':'&#x1F50E; Poids en baisse avant la s&#xE8;che &#x2014; il manque des calories : plats maison et shaker d\'abord.'):A.bwDelta>2.2?'&#x26A0; Plus de 2 kg sur un mois&#x202F;: une partie part en gras. Vise 1 &#xE0; 1,7 kg/mois &#x2014; l&#xE8;ve un peu le pied sur le surplus.':A.bwDelta>=0.6?'&#x2705; Rythme de prise propre (1-1,7 kg/mois = la zone). Continue pareil.':'&#x1F50E; Prise trop lente pour un bulk &#x2014; il manque des calories quelque part (petits-d&#xE9;j&#x202F;?).')};
}
// (15/08 soir : bilan du mois COMPLET conservé — RP/rank gérés par FEATURE_RANK, verdict = note /20.)
function mrRender(){
  var body=document.getElementById('wrBody'); if(!body||!MR||!MR.A) return;
  WRC.month(body); // semaine.js
}

// ── Mode gel (bloc autonome sous le calendrier, Progression) : vacances/blessure déclarées →
// decay + checks gelés. Pas de liste : les jours ❄ se voient sur le calendrier et se dégèlent
// depuis le modal jour (bouton « Dégeler cette période »). ──
function renderRankPauses(){ /* plus de liste (retour Adrien 01/08) — conservé pour compat des anciens appels */ }
function addRankPause(){
  var t=document.getElementById('rpType'), s=document.getElementById('rpStart'), e=document.getElementById('rpEnd');
  if(!s.value||!e.value||e.value<s.value){ showToast('&#x26A0; Dates de gel invalides'); return; }
  if(!DB.rank) DB.rank={pauses:[]};
  if(!DB.rank.pauses) DB.rank.pauses=[];
  DB.rank.pauses.push({type:t?t.value:'vacances',start:s.value,end:e.value});
  DB.rank.pauses.sort(function(a,b){return a.start.localeCompare(b.start);});
  saveDB();
  s.value=''; e.value='';
  try{ renderCal(); }catch(err){} // rafraîchit le calendrier (jours ❄)
  showToast('&#x2744; P&#xE9;riode gel&#xE9;e &#x2014; rank prot&#xE9;g&#xE9; sur ces dates');
}

// Contexte « reprise après gel » de la séance en cours : gravé dans le log (live.reprise)
// dès l'enregistrement, recalculé en secours si le log n'est pas encore persisté.
function asRepriseCtx(){
  if(!AS) return null;
  if(AS.savedLogId){
    var lg=(DB.logs||[]).find(function(l){return String(l.id)===String(AS.savedLogId);});
    if(lg&&lg.live) return lg.live.reprise||null;
  }
  return gelRepriseCtx(todayStr());
}

// ══════════════════════════════════════════════════
// NOUS DEUX 💞 (26/08/2026) — adaptateur ADRIEN pour partner.js
// Mode observation strict : je pousse un RÉSUMÉ lecture seule de mes jours
// (séances + note, étirements, pdj/créatine/cardio, gel) dans MA ligne
// partner_state ; je LIS celui de Melati. Aucune écriture croisée, jamais.
// ══════════════════════════════════════════════════
var PV_MF={facile:'Facile',ok:'Correct',dur:'Dur',trop:'Trop difficile'};
// Les libellés d'app.js sont écrits en entités HTML (&#xE9;…) : le snapshot part en TEXTE brut
// (l'autre côté échappe tout à l'affichage — sinon « &#x1F525; PUSH » s'affiche tel quel)
function pvDecode(s){
  return String(s==null?'':s).replace(/<[^>]*>/g,'')
    .replace(/&#x([0-9a-fA-F]+);/g,function(_,h){ return String.fromCodePoint(parseInt(h,16)); })
    .replace(/&#(\d+);/g,function(_,d){ return String.fromCodePoint(parseInt(d,10)); })
    .replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").trim();
}
function pvLogType(l){
  var t=null;
  (l.sessions||[]).forEach(function(sid){
    if(t) return;
    if(sid==='sb'||sid.indexOf('autre:')===0){ t='maison'; return; }
    if(sid.indexOf('exo:')===0){ var inf=findExoIndex(sid.slice(4)); if(inf) t=inf.seance.t; return; }
    var sd=DATA.find(function(x){return x.id===sid;}); if(sd) t=sd.t;
  });
  if(t==='pull2') t='pull';
  if(t==='bonus'||!t) t='maison';
  return t;
}
function pvSnapshot(){
  var t=todayStr(), from=rankAddDays(t,-63), days={};
  function D(d){ return days[d]||(days[d]={}); }
  (DB.logs||[]).forEach(function(l){
    if(!l.date||l.date<from||l.date>t) return;
    // Titre court : les SÉANCES seulement (les exos à la carte sont listés dessous) — texte décodé (pas d'entités HTML)
    var names=[];
    (l.sessions||[]).forEach(function(sid){
      if(sid.indexOf('exo:')===0) return;
      if(sid.indexOf('autre:')===0){ names.push(sid.slice(6)); return; }
      var sd=DATA.find(function(x){return x.id===sid;}); if(sd) names.push(pvDecode(sd.name));
    });
    var s={n:names.join(' + ')||(cardioOnlyLog(l)?'Cardio':'À la carte'),t:pvLogType(l),note:liveLogNote20(l),
      dur:l.duration_min||null,time:l.time||'',ctx:(l.live&&l.live.context)||null,rep:(l.live&&l.live.reprise)||null,ex:[]};
    if(l.live&&l.live.exos) l.live.exos.forEach(function(x){
      if(!(x.sets&&x.sets.length)) return;
      s.ex.push({n:pvDecode(getExoName(x.key)),w:x.w,u:pvDecode(x.unite||'kg'),pain:!!x.pain,side:!x.main,
        sets:x.sets.map(function(st){return {r:st.reps,f:st.feel||null,w:(st.w!=null?st.w:x.w)};})});
    });
    (D(l.date).s=D(l.date).s||[]).push(s);
  });
  // « étirements » = étirements de séance OU routine matin/soir — le contenu des routines reste PRIVÉ
  Object.keys(DB.dz||{}).forEach(function(d){ if(d>=from&&d<=t&&dzDayDone(d)) D(d).st=1; });
  Object.keys(DB.nutrition||{}).forEach(function(d){
    if(d<from||d>t) return; var n=DB.nutrition[d]||{};
    if(n.petit_dej) D(d).pdj=1; if(n.shaker) D(d).crea=1; // (cardio non partagé — demande Adrien 26/08)
  });
  for(var d=from; d<=t; d=rankAddDays(d,1)){ var p=gelPauseAt(d); if(p) D(d).gel=p.type; }
  return {app:'adrien',name:'Adrien',ico:pvDecode('&#x1F3CB;'),goal:getWeekGoal(),days:days,
    msg:(DB.pv&&DB.pv.msg)||null,seen:(DB.pv&&DB.pv.seen)||null};
}
// Ce que je VOIS de Melati (forme produite par melati.js → pvSnapshot côté Melati) :
//   day = {s:[{n,ico,t,dur,feel,en,note,ex:[{n,w,u,bonus,sets:[reps],feels:[feel]}],recs:[]}],
//          salsa,eau,crea, mobi:[{n,ico,dur,feel,pain,pw,items:[{n,f}]}], kg}
if(typeof PV!=='undefined') PV.init({
  me:'adrien',other:'melati',meName:'Adrien',otherName:'Melati',meIco:'&#x1F3CB;',otherIco:'&#x1F338;',
  client:function(){ return (typeof sbClient!=='undefined'&&sbClient)?sbClient:null; },
  canPush:function(){ return typeof _cloudPullOk==='undefined'||_cloudPullOk; }, // même garde que user_state (11/08)
  snapshot:pvSnapshot,
  toast:function(m){ try{ showToast(m); }catch(e){} },
  placeholder:'Un petit mot pour Melati avant sa séance…',
  loveCta:'C\'est parti 💪',
  loveEmojis:['💗','🌸','✨','💕','🌷'],
  getMsg:function(){ return DB.pv&&DB.pv.msg||null; },
  setMsg:function(m){ if(!DB.pv) DB.pv={}; DB.pv.msg=m; saveDB(); },
  getSeen:function(){ return DB.pv&&DB.pv.seen||null; },
  setSeen:function(id){ if(!DB.pv) DB.pv={}; DB.pv.seen=id; saveDB(); },
  hasContent:function(day){ return !!(day&&((day.s&&day.s.length)||day.salsa||day.crea||(day.mobi&&day.mobi.length)||day.kg)); },
  // Case : colorée = sport · contour = mobilité · les deux = les deux (pas d'emoji — demande Adrien 26/08)
  daySport:function(day){ return (day.s&&day.s.length)?(day.s[0].t||'others'):null; },
  dayMobi:function(day){ return !!(day.mobi&&day.mobi.length); },
  daySalsa:function(day){ return !!day.salsa; }, // 29/08 : le jour de salsa de Melati = case turquoise, comme sur son calendrier
  tiles:function(days,dates,P){
    var c={s:0,salsa:0,crea:0,mobi:0};
    days.forEach(function(d){ if(!d) return; if(d.s) c.s+=d.s.length; if(d.salsa) c.salsa++; if(d.crea) c.crea++; if(d.mobi&&d.mobi.length) c.mobi++; });
    var g=(P&&P.goal)||3;
    function tile(i,v,o,l){ return '<div class="pv-tile'+(v>=o?' full':'')+'"><span class="pv-tile-i">'+i+'</span><span class="pv-tile-v">'+v+'<small>/'+o+'</small></span><span class="pv-tile-l">'+l+'</span></div>'; }
    return tile('🏋️',c.s,g,'s&#xE9;ances')+tile('💃',c.salsa,3,'salsa')+tile('🧪',c.crea,5,'cr&#xE9;atine')+tile('🧘',c.mobi,5,'mobilit&#xE9;'); // (eau non affichée — demande Adrien)
  },
  dayHtml:function(date,day){
    var E=PV.esc, h='';
    (day.s||[]).forEach(function(s){
      h+='<div class="pd-card t-'+(s.t||'others')+'"><div class="pd-head"><span class="pd-name">'+(s.ico||'')+' '+E(s.n)+'</span>'
        +'<span class="pd-meta">'+(s.dur?s.dur+' min':'')+(s.feel?' &#xB7; ressenti '+s.feel+'/5':'')+'</span></div>';
      (s.ex||[]).forEach(function(x){
        var kg=(x.w!=null&&(!x.u||x.u==='reps'))?x.w+' kg &#xB7; ':'';
        var sets=(x.sets||[]).join('&#xB7;');
        h+='<div class="pd-row"><span class="n">'+(x.bonus?'&#x2B50; ':'')+E(x.n)+'</span><span class="v">'+kg+sets+(x.u&&x.u!=='reps'?' '+E(x.u):'')+'</span></div>';
      });
      (s.recs||[]).forEach(function(r){ h+='<div class="pd-txt" style="color:var(--yellow);font-style:normal;">&#x1F3C6; '+E(r)+'</div>'; });
      if(s.note) h+='<div class="pd-txt">&#x1F4DD; '+E(s.note)+'</div>';
      h+='</div>';
    });
    (day.mobi||[]).forEach(function(m){
      h+='<div class="pd-card t-others"><div class="pd-head"><span class="pd-name">'+(m.ico||'🧘')+' '+E(m.n||'Mobilit&#xE9;')+'</span>'
        +'<span class="pd-meta">'+(m.dur?E(m.dur):'')+(m.feel?' &#xB7; ressenti '+m.feel+'/5':'')+'</span></div>';
      if(m.pain&&m.pain!=='non') h+='<div class="pd-txt" style="color:var(--yellow);font-style:normal;">&#x1FA79; Douleur&#x202F;: '+(m.pain==='oui'?'oui':'un peu')+(m.pw?' &#x2014; '+E(m.pw):'')+'</div>';
      else if(m.pain==='non') h+='<div class="pd-txt" style="font-style:normal;">&#x1F642; Aucune douleur</div>';
      (m.items||[]).forEach(function(it){ h+='<div class="pd-row"><span class="n">'+E(it.n)+'</span>'+(it.f?'<span class="mf mf-'+E(it.f)+'">'+(PV_MF[it.f]||E(it.f))+'</span>':'')+'</div>'; });
      h+='</div>';
    });
    var marks=[];
    if(day.salsa) marks.push('💃 salsa'); if(day.crea) marks.push('🧪 cr&#xE9;atine');
    if(day.kg) marks.push('⚖️ '+String(day.kg).replace('.',',')+' kg');
    if(marks.length) h+='<div class="pd-marks">'+marks.join(' &#xB7; ')+'</div>';
    return h;
  }
});

// ══════════════════════════════════════════════════
// BOOT — déclenché par supabase.js après vérif auth
// ══════════════════════════════════════════════════
initAuth();
