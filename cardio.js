"use strict";
/* ═══ Cardio salle détaillé (19/10/2026, demande Adrien) — MASSUP uniquement ═══
   Remplace l'écran « 1 série de N minutes » des exos cardio du LiveUp (cardio_liss, cardio_rameur)
   par un panneau : type de machine (marche / course tapis, escalier, vélo, rameur, elliptique)
   + PALIERS (durée · vitesse · inclinaison sur tapis, durée · niveau ailleurs) → distance, D+,
   kcal estimées (ACSM sur tapis, METs du Compendium ailleurs, au poids du jour), muscles sollicités.
   Stockage : x.cardio sur l'exo du log live = {type, segs:[{min,kmh,inc}|{min,lvl}], kcalM, hr, kmM,
   res:{min,km,dplus,kcal}} — `res` est figé à la validation (une pesée future ne réécrit rien).
   La série reste 1 « série » de x minutes (compat notes, historique, volume).
   Une COURSE tapis remplit l'objectif hebdo « Courir » et pose le 🏃 au calendrier (cardioLogHasRun),
   sans jamais compter comme une sortie de la progression course extérieure (sport.js). */
var CARDIO_TYPES=[
  {id:'marche',name:'Marche tapis',ico:'&#x1F6B6;',tapis:true,def:{min:20,kmh:6.5,inc:5},mus:['fessiers','mollets','ischios']},
  {id:'course',name:'Course tapis',ico:'&#x1F3C3;',tapis:true,def:{min:10,kmh:8,inc:1},mus:['quadris','mollets','ischios','fessiers']},
  {id:'escalier',name:'Escalier',ico:'&#x1FA9C;',lvl:'Niveau',def:{min:10,lvl:6},mus:['fessiers','quadris','mollets']},
  {id:'velo',name:'V&#xE9;lo',ico:'&#x1F6B4;',lvl:'Niveau',def:{min:20,lvl:8},mus:['quadris','fessiers']},
  {id:'rameur',name:'Rameur',ico:'&#x1F6A3;',lvl:'R&#xE9;sistance',def:{min:10,lvl:5},mus:['dos','quadris','ischios','biceps']},
  {id:'elliptique',name:'Elliptique',ico:'&#x26F7;&#xFE0F;',lvl:'Niveau',def:{min:20,lvl:8},mus:['quadris','fessiers','epaules']}
];
var CARDIO_MUS_LBL={quadris:'Quadriceps',mollets:'Mollets',ischios:'Ischios',fessiers:'Fessiers',dos:'Dos',biceps:'Biceps',epaules:'&#xC9;paules'};
var CARDIO_FEELS=[
  {v:'facile',ico:'&#x1F60C;',lbl:'Facile'},
  {v:'ok',ico:'&#x1F44D;',lbl:'Correct'},
  {v:'dur',ico:'&#x1F975;',lbl:'Dur'}
];

// ── Programme course sur tapis (13/12, demande d'Adrien : « un vrai schéma, 2 séances par semaine, à chaque fois
// légèrement améliorées, et je donne ma sensation par salve ») ──
// 16 séances (~8 semaines à 2/sem). Refonte du 13/12 (soir, Adrien : « pas plus de 20-25 min de tapis ») : chaque séance
// fait EXACTEMENT 25 min — 3 min de marche à 5,5 km/h · course à 1 % (le 1 % compense l'absence de vent) · récup en
// marche · fin en marche inclinée 5 km/h à 8 % (4 min ou plus, pour boucler les 25 min). On allonge d'abord la course
// jusqu'à 18 min d'affilée à 7,5 km/h (séance 7), puis on monte la vitesse : 8 → 8,5 → 9 km/h (≈ 2,7 km en 18 min).
// 7,5 km/h ≈ l'effort de sa 1re course (6,5 km/h à 5 %, ACSM). Chaque bloc de COURSE se note :
// facile · correct · dur · pas tenu. Séance suivante (runPlanState, recalculée depuis les séances) : un bloc « pas tenu »
// → on refait la même (2 fois de suite → on recule d'une) ; tout « facile » → on en saute une ; sinon → la suivante.
var RUN_PLAN=(function(){
  var W={k:'w',min:3,kmh:5.5,inc:1};
  var P=function(m){ return {k:'w',min:m,kmh:5.5,inc:1}; };
  var r=function(m,v){ return {k:'r',min:m,kmh:v||7.5,inc:1}; };
  var S=function(t,mid){ // bouclé à 25 min : la marche inclinée de fin prend le reste (4 min minimum)
    var used=3; mid.forEach(function(b){ used+=b.min; });
    return {t:t,b:[W].concat(mid,[{k:'c',min:Math.max(4,25-used),kmh:5,inc:8}])};
  };
  return [
    S('2 × 6 min',[r(6),P(2),r(6)]),
    S('2 × 7 min',[r(7),P(2),r(7)]),
    S('2 × 8 min',[r(8),P(2),r(8)]),
    S('10 + 6 min',[r(10),P(2),r(6)]),
    S('12 + 4 min',[r(12),P(2),r(4)]),
    S('16 min d’affilée',[r(16)]),
    S('18 min d’affilée',[r(18)]),
    S('18 min, la 2e moitié à 8',[r(9),r(9,8)]),
    S('18 min à 8 km/h',[r(18,8)]),
    S('18 min : 8 · 8,5 · 8',[r(6,8),r(6,8.5),r(6,8)]),
    S('18 min, la 2e moitié à 8,5',[r(9,8),r(9,8.5)]),
    S('18 min à 8,5 km/h',[r(18,8.5)]),
    S('18 min : 8,5 · 9 · 8,5',[r(6,8.5),r(6,9),r(6,8.5)]),
    S('18 min, la 2e moitié à 9',[r(9,8.5),r(9,9)]),
    S('18 min à 9 km/h (≈ 2,7 km)',[r(18,9)]),
    S('18 min : 9 · 9,5 · 9',[r(6,9),r(6,9.5),r(6,9)])
  ];
})();
var RUN_BLOCK_LBL={w:'Marche',r:'Course',c:'Marche inclinée'};
var RUN_FEELS=[{v:'facile',ico:'&#x1F60C;',lbl:'Facile'},{v:'ok',ico:'&#x1F44D;',lbl:'Correct'},{v:'dur',ico:'&#x1F975;',lbl:'Dur'},{v:'echec',ico:'&#x274C;',lbl:'Pas tenu'}];
function runPlanStep(st,fbs){
  var fail=fbs.indexOf('echec')>=0, easy=fbs.length&&fbs.every(function(f){ return f==='facile'; }), max=RUN_PLAN.length;
  if(fail){ st.fails++; if(st.fails>=2){ st.n=Math.max(1,st.n-1); st.fails=0; } }
  else { st.fails=0; st.n=Math.min(max,st.n+(easy?2:1)); }
  return st;
}
function runPlanState(){
  var st={n:1,fails:0,done:0,last:null};
  (DB.logs||[]).slice().sort(function(a,b){ return (a.date+(a.time||'')).localeCompare(b.date+(b.time||'')); }).forEach(function(l){
    ((l.live&&l.live.exos)||[]).forEach(function(x){
      var c=x.cardio; if(!c||c.type!=='course'||!c.plan||!(x.sets||[]).length) return;
      st.n=Math.max(1,Math.min(RUN_PLAN.length,c.plan.n||st.n));
      runPlanStep(st,(c.segs||[]).filter(function(s){ return s.k==='r'; }).map(function(s){ return s.fb||''; }));
      st.done++; st.last=l.date;
    });
  });
  return st;
}
// « 0:00 → 5:00 » : repères à lire sur l'horloge du tapis
function runPlanClock(segs){ var t=0; return segs.map(function(s){ var a=t; t+=cardioNum(s.min)||0; return [a,t]; }); }
function runMmss(m){ var s=Math.round(m*60); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); }
function runPlanHtml(n){
  var P=RUN_PLAN[n-1], clk=runPlanClock(P.b), tot=clk[clk.length-1][1], run=P.b.filter(function(b){ return b.k==='r'; }).reduce(function(a,b){ return a+b.min; },0);
  return '<div class="cd-plan"><div class="cd-plan-h"><span>&#x1F4CB; Programme course &#xB7; s&#xE9;ance '+n+'/'+RUN_PLAN.length+'</span><b>'+P.t+'</b></div>'
    +'<div class="cd-plan-s">'+run+' min de course &#xB7; '+tot+' min en tout</div><ol class="cd-plan-l">'
    +P.b.map(function(b,i){ return '<li class="k-'+b.k+'"><span class="cd-plan-t">'+runMmss(clk[i][0])+'</span><span class="cd-plan-n">'+RUN_BLOCK_LBL[b.k]+'</span><span class="cd-plan-v">'+cardioFr(b.kmh,1)+' km/h &#xB7; '+b.inc+'&#x202F;%</span></li>'; }).join('')
    +'</ol></div>';
}

function cardioType(id){ return CARDIO_TYPES.find(function(t){ return t.id===id; })||CARDIO_TYPES[0]; }
function cardioNum(v){ var n=parseFloat(String(v==null?'':v).replace(',','.')); return isNaN(n)?null:n; }
function cardioFr(n,d){ if(n==null) return '&#x2014;'; var p=Math.pow(10,d||0); return String(Math.round(n*p)/p).replace('.',','); }
function cardioSegDefault(type){ var d=cardioType(type).def, s={min:d.min}; if(d.kmh!=null){ s.kmh=d.kmh; s.inc=d.inc; } else s.lvl=d.lvl; return s; }

// Dernier type utilisé sur cet exo (le rameur part toujours sur « rameur »)
function cardioLastType(key){
  if(key==='cardio_rameur') return 'rameur';
  var logs=DB.logs||[];
  for(var i=0;i<logs.length;i++){
    var ex=(logs[i].live&&logs[i].live.exos)||[];
    for(var j=0;j<ex.length;j++) if(ex[j].key===key&&ex[j].cardio&&ex[j].cardio.type) return ex[j].cardio.type;
  }
  return 'marche';
}
function cardioEnsure(x){
  if(!x.cardio){
    var t=cardioLastType(x.key);
    x.cardio={type:t,segs:[cardioSegDefault(t)],kcalM:null,hr:null,kmM:null};
  }
  return x.cardio;
}

// ── Calculs ──
// Tapis : équations ACSM (marche 0,1·v + 1,8·v·pente + 3,5 · course 0,2·v + 0,9·v·pente + 3,5, v en m/min),
// kcal = VO2 × kg / 1000 × 5. Autres machines : METs du Compendium indexés sur le niveau.
function cardioMetFor(type,lvl){
  var l=lvl||0, clamp=function(v,a,b){ return Math.max(a,Math.min(b,v)); };
  if(type==='escalier') return clamp(4+0.5*l,4,14);
  if(type==='velo') return clamp(3+0.4*l,3,12);
  if(type==='rameur') return clamp(4+0.5*l,4,12);
  return clamp(3.5+0.3*l,3.5,10); // elliptique
}
function cardioCalc(c,kg){
  kg=kg||70;
  var t=cardioType(c.type), r={min:0,km:0,dplus:0,kcal:0,kcalEst:0};
  (c.segs||[]).forEach(function(s){
    var m=Math.max(0,cardioNum(s.min)||0); if(!m) return;
    r.min+=m;
    if(t.tapis){
      var kmh=Math.max(0,cardioNum(s.kmh)||0), g=Math.max(0,cardioNum(s.inc)||0)/100, v=kmh*1000/60;
      var km=kmh*m/60; r.km+=km; r.dplus+=km*1000*g;
      var vo2=t.id==='course'&&s.k!=='w'&&s.k!=='c'?0.2*v+0.9*v*g+3.5:0.1*v+1.8*v*g+3.5; // 13/12 : marches du programme = équation marche
      r.kcalEst+=vo2*kg/1000*5*m;
    } else {
      r.kcalEst+=cardioMetFor(t.id,cardioNum(s.lvl))*3.5*kg/200*m;
    }
  });
  var kmM=cardioNum(c.kmM);
  if(!t.tapis) r.km=kmM&&kmM>0?kmM:0;
  else if(!c.out&&kmM>0) r.km=kmM; // 17/12 : marche + course, la distance affichée par le tapis prime sur l'estimation
  if(c.out){ var dM=cardioNum(c.dplusM); r.dplus=dM&&dM>0?dM:0; } // 16/12 (Courant) : dehors, le D+ vient de Strava, pas de la pente
  var kM=cardioNum(c.kcalM);
  r.kcal=Math.round(kM&&kM>0?kM:r.kcalEst);
  r.kcalEst=Math.round(r.kcalEst);
  r.min=Math.round(r.min*10)/10;
  r.km=Math.round(r.km*100)/100;
  r.dplus=Math.round(r.dplus);
  r.kmh=r.km&&r.min?r.km/(r.min/60):null;
  return r;
}
function cardioPace(r){
  if(!r.km||!r.min) return null;
  var p=Math.round(r.min*60/r.km);
  return Math.floor(p/60)+'&#x2032;'+String(p%60).padStart(2,'0')+'&#x2033;';
}
// 16/12 : une saisie « dehors » (DA Courant, x.cardio.out) garde son type marche / course mais change de nom
// 17/12 (Adrien : « des tapis marche + course, mais hors programme ») : blocs libres, segs[].k = 'w' marche / 'r' course, sans c.plan
function cardioBlocks(c){ return !!c&&!c.plan&&!c.out&&cardioType(c.type).tapis&&(c.segs||[]).some(function(s){ return !!s.k; }); }
function cardioIsMix(c){ return cardioBlocks(c)&&c.segs.some(function(s){ return s.k==='r'; })&&c.segs.some(function(s){ return s.k!=='r'; }); }
function cardioMixType(c){ c.type=c.segs.some(function(s){ return s.k==='r'; })?'course':'marche'; } // que de la marche = une marche, pas une sortie « Courir »
function cardioMixSeg(k,segs){ // nouveau bloc : les réglages du dernier du même genre
  var p=(segs||[]).filter(function(s){ return s.k===k; }).pop(), d=k==='r'?{min:3,kmh:7,inc:5}:{min:5,kmh:5,inc:5};
  return {k:k,min:p?p.min:d.min,kmh:p?p.kmh:d.kmh,inc:p?p.inc:d.inc};
}
// Départ : les blocs du dernier marche + course enregistré, sinon 5 min marche · 3 min course · 2 min marche
function cardioMixStart(){
  var logs=(DB.logs||[]).slice().sort(function(a,b){ return (b.date+(b.time||'')).localeCompare(a.date+(a.time||'')); });
  for(var i=0;i<logs.length;i++){ var ex=(logs[i].live&&logs[i].live.exos)||[];
    for(var j=0;j<ex.length;j++) if((ex[j].sets||[]).length&&cardioIsMix(ex[j].cardio)) return ex[j].cardio.segs.map(function(s){ return {k:s.k==='r'?'r':'w',min:s.min,kmh:s.kmh,inc:s.inc}; }); }
  return [{k:'w',min:5,kmh:5,inc:5},{k:'r',min:3,kmh:7,inc:5},{k:'w',min:2,kmh:5,inc:5}];
}
function cardioName(c){ var t=cardioType(c&&c.type); if(cardioIsMix(c)) return 'Marche + course tapis'; return c&&c.out&&t.tapis?t.name.replace(' tapis',' dehors'):t.name; }
function cardioMusTxt(type){ return cardioType(type).mus.map(function(m){ return CARDIO_MUS_LBL[m]; }).join(' &#xB7; '); }
// Résumé une ligne (calendrier, bilan) : « 🏃 Course tapis · 10 min · 1 km · 104 kcal »
function cardioSummary(c){
  if(!c) return '';
  var t=cardioType(c.type), r=c.res||cardioCalc(c,getProfileBodyWeight());
  var p=[t.ico+' '+cardioName(c)+(c.plan?' &#xB7; programme '+c.plan.n+'/'+RUN_PLAN.length:''),cardioFr(r.min,1)+' min'];
  if(r.km) p.push(cardioFr(r.km,2)+' km');
  if(r.dplus) p.push('D+ '+r.dplus+' m');
  if(r.kcal) p.push(r.kcal+' kcal');
  if(c.pain&&typeof painZoneLabel==='function') p.push('douleur '+painZoneLabel(c.pain).toLowerCase());
  return p.join(' &#xB7; ');
}
// Détail des paliers : « 10 min à 6 km/h · 5 % » / « 15 min niv. 8 »
function cardioSegsTxt(c){
  var t=cardioType(c.type), mix=cardioIsMix(c);
  return (c.segs||[]).filter(function(s){ return cardioNum(s.min)>0; }).map(function(s){
    return cardioFr(cardioNum(s.min),1)+' min '+(mix?(s.k==='r'?'de course ':'de marche '):'')+(t.tapis
      ?'&#xE0; '+cardioFr(cardioNum(s.kmh),1)+' km/h &#xB7; '+cardioFr(cardioNum(s.inc),1)+'&#x202F;%'
      :(t.lvl==='R&#xE9;sistance'?'r&#xE9;s. ':'niv. ')+cardioFr(cardioNum(s.lvl),0));
  }).join(' &#x2192; ');
}
// Une course tapis menée au bout = une sortie « Courir » de la semaine (objectif + 🏃 calendrier)
function cardioLogHasRun(l){
  if(!l) return false;
  // 20/12 (Adrien : « si ça dure moins de 10 minutes, ça ne devrait pas compter ») : une course compte dès 10 min au total
  // (échauffement et retour au calme compris). Durée inconnue (vieilles saisies) = comptée comme avant.
  var long=function(m){ return m==null||!(m>0)||m>=10; };
  if(l.sport==='course') return long(l.duration_min);
  return !!(l.live&&l.live.exos||[]).some(function(x){
    return x.cardio&&x.cardio.type==='course'&&(x.sets||[]).length>0&&long(x.cardio.res&&x.cardio.res.min);
  });
}
// Rien que du cardio (r2, Adrien : « la séance cardio s'appelle juste Séance ») : elle s'appelle Cardio partout.
// Formulaire « ça comptait cardio » sans rien d'autre coché : aucune séance, l.cardio seul.
function cardioOnlyExos(list){ var d=(list||[]).filter(function(x){ return (x.sets||[]).length; }); if(!d.length) d=list||[]; return d.length>0&&d.every(function(x){ return !!x.cardio||exoIsCardio(x.key); }); }
function cardioOnlyLog(l){
  if(!l||l.sport) return false;
  var ss=l.sessions||[];
  if(ss.some(function(s){ return s.indexOf('exo:')!==0||!exoIsCardio(s.slice(4)); })) return false;
  return l.live&&(l.live.exos||[]).length?cardioOnlyExos(l.live.exos):ss.length>0||!!l.cardio;
}
// Texte brut pour l'export Excel (les libellés de l'app sont en entités HTML)
function cardioPlain(s){ return String(s||'').replace(/&#x([0-9A-Fa-f]+);/g,function(m,h){ return String.fromCodePoint(parseInt(h,16)); }); }
// Lignes « Course & sports » de l'export coach (mêmes 17 colonnes que les sorties sport.js)
function cardioExportRows(logs,txt,r1){
  var rows=[], FE={facile:'facile',ok:'moyen',dur:'dur',echec:'très dur'};
  logs.forEach(function(l){
    ((l.live&&l.live.exos)||[]).forEach(function(x){
      if(!x.cardio||!(x.sets||[]).length) return;
      var c=x.cardio, r=c.res||cardioCalc(c,getProfileBodyWeight()), t=cardioType(c.type);
      var sec=Math.round(r.min*60), pace=r.km?Math.round(sec/r.km):null;
      var pain=c.pain?(typeof painZoneLabel==='function'?painZoneLabel(c.pain):c.pain):'';
      rows.push([l.date,l.time||'',(c.out?'Cardio · ':'Cardio salle · ')+cardioPlain(cardioName(c)),r.km||null,r1(r.min),pace?Math.floor(pace/60)+':'+String(pace%60).padStart(2,'0'):'',pace,
        r.kmh?r1(r.kmh):null,r.dplus||null,cardioNum(c.hr),cardioNum(c.hrMax),cardioNum(c.cad),r.kcal||null,FE[(x.sets[0]||{}).feel]||'',pain,'',txt(cardioPlain(cardioSegsTxt(c))+(c.rpe?' · effort perçu '+c.rpe+'/10':''))]);
    });
  });
  return rows;
}

// ── Panneau LiveUp ──
// 13/12 (Adrien : « la page courir est un peu galère à comprendre » + « pas grave si je raccourcis la marche de fin :
// si les 2 blocs de course sont validés, la course du jour est validée ») — course tapis refaite :
//  · pas encore choisi → la séance du programme (frise + étapes) et UN bouton ; « course libre » en lien discret ;
//  · dans le programme → étapes en frise (horloge du tapis), réglages lisibles, ✎ pour ajuster un bloc,
//    ressenti sous chaque bloc de course, marche inclinée de fin FACULTATIVE (raccourcir ou passer) ;
//    les blocs de course notés = séance validée ;
//  · course libre et autres machines → paliers comme avant.
var _cdEdit={};
function runPlanBarHtml(segs,big){
  var clk=runPlanClock(segs), tot=clk.length?clk[clk.length-1][1]:0; if(!tot) return '';
  return '<div class="cd-frise'+(big?' big':'')+'" aria-hidden="true">'+segs.map(function(b){ var m=cardioNum(b.min)||0;
    return m?'<i class="k-'+(b.k||'r')+'" style="flex:'+m/tot+'">'+(big&&b.k==='r'&&m>=4?'<span>'+cardioFr(m,1)+'&#x2032;</span>':'')+'</i>':''; }).join('')+'</div>';
}
function runPlanIntroHtml(n){
  var P=RUN_PLAN[n-1], run=P.b.filter(function(b){ return b.k==='r'; }), runMin=run.reduce(function(a,b){ return a+b.min; },0);
  var clk=runPlanClock(P.b);
  return '<div class="cd-plan cd-plan2"><div class="cd-plan-k">&#x1F4CB; Programme course &#xB7; s&#xE9;ance '+n+'/'+RUN_PLAN.length+'</div>'
    +'<div class="cd-plan-t2">'+P.t+'</div>'
    +'<div class="cd-plan-s">'+runMin+' min de course sur 25 min &#xB7; tu suis l\'horloge du tapis</div>'
    +runPlanBarHtml(P.b,true)
    +'<ol class="cd-plan-l">'+P.b.map(function(b,i){ return '<li class="k-'+b.k+'"><span class="cd-plan-t">'+runMmss(clk[i][0])+'</span><span class="cd-plan-n">'+RUN_BLOCK_LBL[b.k]+' &#xB7; '+b.min+' min</span><span class="cd-plan-v">'+cardioFr(b.kmh,1)+' km/h &#xB7; '+b.inc+'&#x202F;%</span></li>'; }).join('')+'</ol>'
    +'<div class="cd-plan-how">Pendant la s&#xE9;ance&#x202F;: tu notes chaque bloc de course (facile &#xB7; correct &#xB7; dur &#xB7; pas tenu). La prochaine s&#xE9;ance s\'ajuste toute seule.</div></div>';
}
function asRunStepsHtml(x,c){
  var clk=runPlanClock(c.segs), runs=c.segs.filter(function(s){ return s.k==='r'; }), rated=runs.filter(function(s){ return !!s.fb; }).length;
  var h=runPlanBarHtml(c.segs,true)+'<ol class="cd-steps">';
  c.segs.forEach(function(s,i){
    var k=s.k||'r', m=cardioNum(s.min)||0, ed=!!_cdEdit[i], opt=k==='c';
    h+='<li class="cd-step k-'+k+(opt&&!m?' off':'')+(k==='r'&&s.fb?' rated':'')+'">'
      +'<div class="cd-step-t">'+runMmss(clk[i][0])+'</div>'
      +'<div class="cd-step-b"><div class="cd-step-h"><b>'+RUN_BLOCK_LBL[k]+'</b>'
      +'<span class="cd-step-m">'+(m?cardioFr(m,1)+' min':'pass&#xE9;e')+'</span>'
      +'<button type="button" class="cd-step-ed" aria-expanded="'+ed+'" onclick="asRunStepEdit('+i+')" aria-label="Ajuster ce bloc">&#x270E;</button></div>'
      +(m?'<div class="cd-step-v">'+cardioFr(cardioNum(s.kmh),1)+' km/h &#xB7; '+cardioFr(cardioNum(s.inc),1)+'&#x202F;%</div>':'')
      +(opt?'<div class="cd-step-opt">Facultative&#x202F;: raccourcis-la (&#x270E;) ou '+(m?'<button type="button" class="cd-link" onclick="asRunSkipCool(true)">passe-la</button>':'<button type="button" class="cd-link" onclick="asRunSkipCool(false)">remets-la</button>')+'.</div>':'')
      +(ed?'<div class="cd-seg-grid">'+asCardioField(i,'min','Dur&#xE9;e','min',s.min,'decimal')+asCardioField(i,'kmh','Vitesse','km/h',s.kmh,'decimal')+asCardioField(i,'inc','Inclinaison','%',s.inc,'decimal')+'</div>':'')
      +(k==='r'?'<div class="cd-bfeel" role="group" aria-label="Ressenti de ce bloc de course">'+RUN_FEELS.map(function(f){
          return '<button type="button" class="cd-bf'+(s.fb===f.v?' on':'')+(f.v==='echec'?' fail':'')+'" aria-pressed="'+(s.fb===f.v)+'" onclick="asRunBlockFeel('+i+',\''+f.v+'\')"><span aria-hidden="true">'+f.ico+'</span>'+f.lbl+'</button>'; }).join('')+'</div>':'')
      +'</div></li>';
  });
  h+='</ol>';
  h+='<div class="cd-valid'+(rated===runs.length?' ok':'')+'">'+(rated===runs.length
    ?'&#x2705; Blocs de course not&#xE9;s&#x202F;: ta course du jour est valid&#xE9;e (la marche de fin est en option).'
    :'&#x1F3C3; Note '+(runs.length>1?'tes '+runs.length+' blocs':'ton bloc')+' de course ('+rated+'/'+runs.length+')&#x202F;: c\'est ce qui valide la s&#xE9;ance.')+'</div>';
  return h;
}
function asCardioPanelHtml(x){
  if(cdcOn()){ var hc=cdcPanelHtml(x); if(hc) return hc; } // DA Courant (16/12) : 3 modes, programme, bloc en cours, saisie libre, autre machine
  var c=cardioEnsure(x), t=cardioType(c.type);
  var editing=AS.pend&&AS.pend.editIdx!=null;
  var feel=c.feel||(editing?(x.sets[AS.pend.editIdx]||{}).feel:null);
  var h='<div class="cd-panel">';
  h+='<div class="as-exo-kicker">'+AS.sname+'</div>';
  h+='<div class="as-exo-name lg">'+(editing?'&#x270E; Corriger le cardio':'Cardio')+'</div>';
  h+='<div class="as-lbl">Quelle machine&#x202F;?</div><div class="cd-types">';
  CARDIO_TYPES.forEach(function(tt){
    h+='<button class="cd-type'+(tt.id===c.type?' on':'')+(tt.id==='course'?' run':'')+'" onclick="asCardioType(\''+tt.id+'\')"><span class="cd-type-ico">'+tt.ico+'</span><span class="cd-type-name">'+tt.name+'</span></button>';
  });
  h+='</div>';
  var plan=c.type==='course'&&!editing?c.plan:null;
  // 1) Course pas encore lancée : la séance du programme, un seul bouton
  if(c.type==='course'&&!editing&&!plan&&!c.free){
    var rs=runPlanState();
    h+=runPlanIntroHtml(rs.n)+'<button class="as-cta as-cta-full cd-plan-go" onclick="asRunPlanLoad('+rs.n+')">&#x25B6; Faire cette s&#xE9;ance</button>';
    h+='<div class="cd-alt"><button type="button" class="cd-link" onclick="asRunFree()">Course libre, sans programme</button></div>';
    h+='<div class="as-skip-row"><button class="as-skip-pill" onclick="asSkipExo()">&#x23ED;&#x23ED; Passer le cardio</button></div></div>';
    return h;
  }
  // 2) Dans le programme : étapes en frise
  if(plan){
    h+='<div class="cd-note run cd-plan-on"><b>&#x1F4CB; S&#xE9;ance '+plan.n+'/'+RUN_PLAN.length+' &#xB7; '+RUN_PLAN[plan.n-1].t+'</b><br>Rep&#xE8;res = horloge du tapis &#xB7; compte dans &#xAB;&#x202F;Courir&#x202F;&#xBB;. <button class="cd-link" onclick="asRunPlanOff()">Sortir du programme</button></div>';
    h+=asRunStepsHtml(x,c);
  } else {
    if(c.type==='course') h+='<div class="cd-note run">&#x1F3C3; Course libre &#x2014; compte dans ton objectif &#xAB;&#x202F;Courir&#x202F;&#xBB;.'+(editing?'':' <button class="cd-link" onclick="asRunFree(false)">Revenir au programme</button>')+'</div>';
    if(c.type==='marche') h+='<div class="cd-note">Zone 2&#x202F;: 5&#x202F;% &#xB7; 6,5 km/h &#xB7; 20-25 min non-stop, ~130-140 bpm. <button class="cd-link" onclick="asCardioPreset()">Appliquer</button></div>';
    h+='<div class="as-lbl">Paliers <span class="cd-hint">un palier = des r&#xE9;glages tenus</span></div>';
    c.segs.forEach(function(s,i){
      h+='<div class="cd-seg"><div class="cd-seg-head"><span>'+(s.k?RUN_BLOCK_LBL[s.k]:'Palier '+(i+1))+'</span>'
        +(c.segs.length>1?'<button class="cd-seg-del" onclick="asCardioDelSeg('+i+')" aria-label="Retirer le palier '+(i+1)+'">&#x2715;</button>':'')+'</div>'
        +'<div class="cd-seg-grid'+(t.tapis?'':' two')+'">'
        +asCardioField(i,'min','Dur&#xE9;e','min',s.min,'numeric')
        +(t.tapis
          ?asCardioField(i,'kmh','Vitesse','km/h',s.kmh,'decimal')+asCardioField(i,'inc','Inclinaison','%',s.inc,'decimal')
          :asCardioField(i,'lvl',t.lvl,'',s.lvl,'decimal'))
        +'</div></div>';
    });
    h+=c.type==='course'||cardioBlocks(c)
      ?'<div class="cd-seg-grid two"><button class="cd-add" onclick="cdcMixAdd(\'w\')">&#xFF0B; Marche</button><button class="cd-add" onclick="cdcMixAdd(\'r\')">&#xFF0B; Course</button></div>'
      :'<button class="cd-add" onclick="asCardioAddSeg()">&#xFF0B; Ajouter un palier</button>';
  }
  h+='<div id="cdTotals">'+asCardioTotalsHtml(c)+'</div>';
  h+='<details class="cd-more"'+(c.kcalM||c.hr||c.kmM?' open':'')+'><summary>Ce que la machine affiche <span class="cd-hint">optionnel</span></summary><div class="cd-seg-grid'+(t.tapis?' two':'')+'">'
    +asCardioField(-1,'kcalM','Calories','kcal',c.kcalM,'numeric')
    +asCardioField(-1,'hr','FC moyenne','bpm',c.hr,'numeric')
    +(t.tapis&&!cardioBlocks(c)?'':asCardioField(-1,'kmM','Distance','km',c.kmM,'decimal'))
    +'</div></details>';
  if(!plan){
    h+='<div class="as-lbl">C\'&#xE9;tait comment&#x202F;?</div><div class="as-feel-row cd-feels">';
    CARDIO_FEELS.forEach(function(f){
      h+='<button class="as-feel'+(feel===f.v?' on':'')+'" onclick="asCardioFeel(\''+f.v+'\')"><span>'+f.ico+'</span>'+f.lbl+'</button>';
    });
    h+='</div>';
  }
  if(plan) feel=runPlanFeel(c);
  h+='<button id="cdDone" class="as-cta as-cta-full cd-done'+(feel&&cardioCalc(c).min>0?'':' cd-wait')+'" onclick="asCardioDone()">&#x2713; '+(editing?'Enregistrer la correction':(plan?'Course termin&#xE9;e':'Cardio termin&#xE9;'))+'</button>';
  if(!editing) h+='<div class="as-skip-row"><button class="as-skip-pill" onclick="asSkipExo()">&#x23ED;&#x23ED; Passer le cardio</button></div>';
  h+='</div>';
  return h;
}
function asRunStepEdit(i){ _cdEdit[i]=!_cdEdit[i]; asRender(); }
// Marche inclinée de fin : facultative (13/12, Adrien) — la passer = 0 min (retirée à la validation), la remettre = sa durée du programme
function asRunSkipCool(off){
  var x=asCardioCur(); if(!x||!x.cardio.plan) return;
  var P=RUN_PLAN[x.cardio.plan.n-1];
  x.cardio.segs.forEach(function(s,i){ if(s.k==='c'){ var d=P&&P.b[i]&&P.b[i].k==='c'?P.b[i].min:4; s.min=off?0:d; } });
  asSave(); asRender();
}
// Course libre (sans programme) ↔ retour au programme
function asRunFree(on){
  var x=asCardioCur(); if(!x) return;
  if(on===false){ delete x.cardio.free; delete x.cardio.plan; x.cardio.segs=[cardioSegDefault('course')]; }
  else { x.cardio.free=1; delete x.cardio.plan; }
  asSave(); asRender();
}
function asCardioField(i,f,lbl,unit,val,mode){
  var id='cd-'+(i<0?'x':i)+'-'+f;
  return '<label class="cd-field" for="'+id+'"><span class="cd-field-lbl">'+lbl+'</span>'
    +'<span class="cd-field-box"><input id="'+id+'" class="ed-input cd-input" type="text" inputmode="'+mode+'" autocomplete="off" value="'+(val==null?'':String(val).replace('.',','))+'" oninput="asCardioInput('+i+',\''+f+'\',this.value)" onchange="asCardioChanged()">'
    +(unit?'<span class="cd-unit">'+unit+'</span>':'')+'</span></label>';
}
function asCardioTotalsHtml(c){
  var t=cardioType(c.type), r=cardioCalc(c,getProfileBodyWeight());
  var st=[[cardioFr(r.min,1)+' min','Dur&#xE9;e']];
  if(t.tapis){ st.push([cardioFr(r.km,2)+' km','Distance']); st.push([r.dplus+' m','D&#xE9;nivel&#xE9; +']); }
  else if(r.km) st.push([cardioFr(r.km,2)+' km','Distance']);
  st.push([(cardioNum(c.kcalM)>0?'':'&#x2248;&#x202F;')+r.kcal+' kcal',cardioNum(c.kcalM)>0?'Calories (machine)':'Calories']);
  if(t.tapis&&r.km){ st.push([cardioPace(r)+'/km','Allure']); st.push([cardioFr(r.kmh,1)+' km/h','Vitesse moy.']); }
  var h='<div class="sp-stats cd-stats">';
  st.forEach(function(s){ h+='<div class="sp-stat"><b>'+s[0]+'</b><span>'+s[1]+'</span></div>'; });
  h+='</div><div class="cd-mus">&#x1F4AA; '+cardioMusTxt(c.type)+'</div>';
  return h;
}
function asCardioCur(){ var x=AS&&AS.exos&&AS.exos[AS.cur]; return x&&x.cardio?x:null; }
function asCardioRefresh(){
  var x=asCardioCur(); if(!x) return;
  var el=document.getElementById('cdTotals'); if(el) el.innerHTML=asCardioTotalsHtml(x.cardio);
  var b=document.getElementById('cdDone');
  if(b){ var editing=AS.pend&&AS.pend.editIdx!=null, feel=x.cardio.plan&&!editing?runPlanFeel(x.cardio):x.cardio.feel||(editing?(x.sets[AS.pend.editIdx]||{}).feel:null);
    b.classList.toggle('cd-wait',!(feel&&cardioCalc(x.cardio).min>0)); }
}
// Saisie sans re-render (garde le focus et le clavier ouverts)
function asCardioInput(i,f,v){
  var x=asCardioCur(); if(!x) return;
  var n=cardioNum(v), val=n==null?null:Math.max(0,n);
  if(i<0) x.cardio[f]=val; else if(x.cardio.segs[i]) x.cardio.segs[i][f]=val;
  asSave(); asCardioRefresh();
}
// Programme : la frise et les durées affichées suivent la saisie une fois le champ quitté (pas pendant la frappe : clavier)
function asCardioChanged(){ var x=asCardioCur(); if(x&&x.cardio.plan) asRender(); }
function asCardioType(id){
  var x=asCardioCur(); if(!x||x.cardio.type===id) return;
  var oldT=cardioType(x.cardio.type), nt=cardioType(id);
  // On garde les durées ; les réglages changent de nature (vitesse/inclinaison ↔ niveau) seulement si besoin
  x.cardio.segs=x.cardio.segs.map(function(s){
    var d=cardioSegDefault(id); d.min=s.min;
    if(!!oldT.tapis===!!nt.tapis){ if(nt.tapis){ d.kmh=s.kmh; d.inc=s.inc; } else d.lvl=s.lvl; }
    return d;
  });
  x.cardio.type=id; x.cardio.kmM=null; // la distance affichée appartient à la machine d'avant
  if(id!=='course') delete x.cardio.plan;
  asSave(); asRender();
}
// Ressenti global d'une séance du programme = le pire de ses blocs de course (« pas tenu » compte comme « dur »)
function runPlanFeel(c){
  var fb=(c.segs||[]).filter(function(s){ return s.k==='r'; }).map(function(s){ return s.fb; });
  if(!fb.length||fb.some(function(f){ return !f; })) return null;
  return fb.some(function(f){ return f==='dur'||f==='echec'; })?'dur':fb.some(function(f){ return f==='ok'; })?'ok':'facile';
}
function asRunPlanLoad(n){
  var x=asCardioCur(); if(!x||!RUN_PLAN[n-1]) return;
  x.cardio.type='course'; x.cardio.plan={n:n}; delete x.cardio.free; x.cardio.kmM=null; _cdEdit={};
  x.cardio.segs=RUN_PLAN[n-1].b.map(function(b){ return {k:b.k,min:b.min,kmh:b.kmh,inc:b.inc}; });
  delete x.cardio.feel; asSave(); asRender();
}
function asRunPlanOff(){
  var x=asCardioCur(); if(!x) return;
  delete x.cardio.plan; x.cardio.free=1; x.cardio.segs=x.cardio.segs.filter(function(s){ return cardioNum(s.min)>0; }).map(function(s){ return {min:s.min,kmh:s.kmh,inc:s.inc}; });
  if(!x.cardio.segs.length) x.cardio.segs=[cardioSegDefault('course')];
  asSave(); asRender();
}
function asRunBlockFeel(i,v){
  var x=asCardioCur(); if(!x||!x.cardio.segs[i]) return;
  x.cardio.segs[i].fb=v; asSave(); asRender();
}
function asCardioPreset(){
  var x=asCardioCur(); if(!x) return;
  x.cardio.segs=[{min:20,kmh:6.5,inc:5}];
  asSave(); asRender();
}
function asCardioAddSeg(){
  var x=asCardioCur(); if(!x) return;
  var last=x.cardio.segs[x.cardio.segs.length-1]||cardioSegDefault(x.cardio.type);
  var cp=JSON.parse(JSON.stringify(last)); delete cp.fb; x.cardio.segs.push(cp);
  asSave(); asRender();
  setTimeout(function(){ var el=document.getElementById('cd-'+(x.cardio.segs.length-1)+'-min'); if(el) el.scrollIntoView({block:'center',behavior:'smooth'}); },60);
}
function asCardioDelSeg(i){
  var x=asCardioCur(); if(!x||x.cardio.segs.length<2) return;
  x.cardio.segs.splice(i,1); if(cardioBlocks(x.cardio)) cardioMixType(x.cardio);
  asSave(); asRender();
}
function asCardioFeel(v){
  var x=asCardioCur(); if(!x) return;
  x.cardio.feel=v;
  asSave(); asRender();
}
function asCardioDone(){
  var x=asCardioCur(); if(!x) return;
  var c=x.cardio, editing=AS.pend&&AS.pend.editIdx!=null;
  var feel=c.feel||(editing?(x.sets[AS.pend.editIdx]||{}).feel:null);
  if(c.plan&&!editing){
    feel=runPlanFeel(c);
    if(!feel){ showToast('Note chaque bloc de course (facile, correct, dur ou pas tenu) &#x1F447;'); var bf=document.querySelector('.cd-bfeel'); if(bf) bf.scrollIntoView({block:'center',behavior:'smooth'}); return; }
  }
  c.segs=c.segs.filter(function(s){ return cardioNum(s.min)>0; });
  if(!c.segs.length){ c.segs=[cardioSegDefault(c.type)]; asRender(); showToast('Indique la dur&#xE9;e de ton palier'); return; }
  // Bouton jamais grisé (un bouton mort sans explication = frustrant) : il dit ce qui manque
  if(!feel){ showToast('Dis-moi d\'abord comment c\'&#xE9;tait &#x1F447;'); var fr=document.querySelector('.cd-feels'); if(fr) fr.scrollIntoView({block:'center',behavior:'smooth'}); return; }
  if(cdcOn()) cdcBegin(); // cardio seul : la séance commence ici si aucun bloc n'a été lancé (16/12)
  c.res=cardioCalc(c,getProfileBodyWeight()); // figé : une pesée future ne réécrit pas cette séance
  delete c.feel; delete c.free;
  if(cardioBlocks(c)) cardioMixType(c);
  var mins=Math.max(1,Math.round(c.res.min));
  x.n=1; x.weight=mins;
  if(!editing) AS.pend={reps:mins,feel:feel,setNo:AS.setIdx};
  else { AS.pend.reps=mins; AS.pend.feel=feel; AS.pend.w=mins; }
  asStopRest();
  if(c.type==='course') AS.runNew=1; // le message attend la vraie sauvegarde (cardioSavedToast)
  asValidateSet();
}
// 16/12 (Adrien) : « Course enregistrée » s'affiche APRÈS les questions de fin, quand le log existe vraiment
// (appelé par asSaveAndReport juste après asPersistLog). Séance reprise sans nouvelle course : aucun message.
function cardioSavedToast(){
  if(!AS||!AS.runNew||!AS.savedLogId) return;
  delete AS.runNew;
  var l=(DB.logs||[]).find(function(x){ return String(x.id)===String(AS.savedLogId); });
  if(l&&cardioLogHasRun(l)) showToast('&#x1F3C3; Course enregistr&#xE9;e &#x2014; objectif &#xAB;&#x202F;Courir&#x202F;&#xBB; coch&#xE9;',null,true);
}

// ── Séance CARDIO SEULE (19/10) : « Un autre sport ? › Course › À la salle » ──
// Un LiveUp d'un seul exo cardio, ouvert directement sur le panneau. Pas de note /20,
// 0 séance de salle (logWeight ignore le cardio) ; une course tapis coche « Courir ».
function asStartCardio(type){
  asLoad();
  if(AS&&AS.step&&AS.step!=='setup'&&AS.step!=='setup2'&&AS.step!=='report'&&AS.exos&&AS.exos.length){
    if(cdcOn()&&cdcSolo()&&!AS.startTs){ asShowOverlay(); return; } // cardio choisi mais pas lancé : on y revient, sans message
    showToast('Un LiveUp est d&#xE9;j&#xE0; en cours &#x2014; je te le rouvre');
    asShowOverlay(); return;
  }
  var x=asMakeExo('cardio_liss',false);
  AS={createdTs:Date.now(),step:'exo',sel:{sid:null,chosen:{},extras:[],legsMain:null},sound:true,
      startTs:cdcOn()?null:Date.now(),exos:[x],cur:0,setIdx:1,phase:'work',introIdx:0,restEnd:null,restTotal:0,
      end:{energy:null,feeling:null,pain:null,painNote:''},applied:[],repIdx:0,hype:asPick(AS_HYPE),
      sid:null,sname:'Cardio salle',stype:'bonus'};
  cardioEnsure(x);
  if(type&&type!==x.cardio.type){ var t=cardioType(type); x.cardio.type=type; x.cardio.segs=[cardioSegDefault(type)]; if(!t.tapis) x.cardio.kmM=null; }
  if(!cdcOn()) try{ initReminders(); DB.reminders.workoutStartedDate=todayStr(); saveDB(); }catch(e){} // Courant : seulement au 1er bloc lancé (cdcBegin)
  asSave(); asShowOverlay();
}

// ═══ DA « Courant » (16/12/2026, maquette v5 validée par Adrien : LV.cardio · LV.seche · LV.cstep · LV.libre) ═══
// Habillage seulement, et seulement si <html> porte da-courant : sinon asCardioPanelHtml rend l'écran d'avant.
// Aucune logique changée : programme (RUN_PLAN, runPlanState), ressentis par bloc, validation (asCardioDone) identiques.
// État d'écran x.cdc, sur l'exo du LiveUp en cours (sauvé avec AS, jamais recopié dans le log : asPersistLog liste ses champs) :
//   absent → choix des modes · {m:'mix'} → marche + course par blocs, hors programme · {m:'seche'} → séance du programme, puis bloc en cours {i, t0, pz, els:[s déjà faites par bloc]}
//   {m:'course'|'marche'} → saisie libre (tapis ou dehors) · {m:'autre'} → machine + paliers · dirty:1 = une saisie a commencé
//
// CARTE DES ÉCRANS (16/12 soir, Adrien bloqué dans le cardio : « je sais pas où aller, je peux pas annuler ») :
//   Quel programme ? ⇄ Cardio (4 modes) ⇄ Mode sèche → blocs 1…n → questions de fin → bilan
//                                       ⇄ Course / Marche / Autre machine → questions de fin → bilan
//   Carré en bas à gauche = écran précédent (cdcBack), toujours. Croix en haut à gauche = quitter (cdcLeave).
//   Cardio seul : rien n'existe avant un bloc lancé ou un enregistrement (cdcBegin) ; quitter = aucune trace (cdcQuit).
//   Dans une vraie séance : « Passer le cardio » (choix des modes, ou croix une fois lancé) ; le retour du 1er écran
//   rouvre l'exo d'avant, comme partout dans le LiveUp.
// Champs optionnels de x.cardio posés par la saisie libre (gardés dans le log avec le reste de x.cardio) :
//   out:1 (dehors) · kmM (distance dehors) · hrMax · cad (pas/min) · dplusM (D+ dehors) · vmax (km/h) · rpe (1-10) · pain (clé PAIN_CAT)
var CDC_PAINS=[['','Aucune'],['genou','Genou'],['tibia','Tibia'],['mollet','Mollet'],['cheville','Cheville'],['hanche','Hanche'],['basdos','Dos']];
var CDC_SVG={
  back:'<path d="M15 18l-6-6 6-6"/>',
  minus:'<path d="M6 12h12"/>', plus:'<path d="M12 6v12M6 12h12"/>', x:'<path d="M18 6 6 18M6 6l12 12"/>',
  marche:'<circle cx="13" cy="4.2" r="1.9"/><path d="M13 8.2 10.8 14l3.4 2.6 1.2 4.4M10.8 14l-1.2 3.4L7 21M12.8 8.4 9 10.2l-1 3.2M13.2 8.6l2 2.8 2.8 1"/>',
  course:'<circle cx="15.5" cy="4.500" r="1.9"/><path d="M6.500 9.500 10.500 7l3.300 2.400-2.800 4.300 3.500 2.600-1 4.700M10.200 14.500 8.300 17.500 4 18M14.500 9.800l1.700 2.200 3.300-.2"/>',
  escalier:'<path d="M3 20h4.500v-4H12v-4h4.500V8H21V4"/>',
  velo:'<circle cx="5.500" cy="16.500" r="3.500"/><circle cx="18.500" cy="16.500" r="3.500"/><path d="M5.500 16.500 9 9.500h6.500l3 7M9 9.500l3.500 7h-7M12.500 16.500l3-7-.8-3H17M7.500 7h3"/>',
  rameur:'<circle cx="7.500" cy="5" r="1.900"/><path d="M7.500 9 6.500 15H11l3-3.500 3.500 5M7.500 10.500l7-1.500M3 19.500h18M14.500 6.500v5M19.500 14v5.500"/>',
  elliptique:'<circle cx="9" cy="4" r="1.900"/><path d="M9 8v5.500l3 2.500v3M9 13.500 6.500 16v3M9 9l5.500 1.500M16 4.500 14 14M4 19h10"/><circle cx="18" cy="17" r="3"/>',
  pause:'<path d="M9 5v14M15 5v14"/>',
  play:'<path d="M8 5.5v13l10.5-6.5z"/>'
};
var _cdcIv=null;
function cdcOn(){ try{ return document.documentElement.classList.contains('da-courant'); }catch(e){ return false; } }
function cdcIco(k){ return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+CDC_SVG[k]+'</svg>'; }
function cdcMmss(sec){ sec=Math.max(0,Math.round(sec)); return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); }

// ── Où en est-on ? ──
// Cardio SEUL = aucune séance autour : ni programme, ni reprise d'un log, que du cardio dans la liste
function cdcSolo(){ return !!(AS&&!AS.sid&&!AS.resumeLogId&&(AS.exos||[]).length&&AS.exos.every(function(x){ return exoIsCardio(x.key); })); }
// Cardio seul où rien n'a été fait : jamais de questions, de note ni de bilan (gardes de app-4)
function cdcEmptySolo(){ return cdcSolo()&&!AS.savedLogId&&!AS.exos.some(function(x){ return (x.sets||[]).length; }); }
function cdcDropEmpty(){ if(!cdcEmptySolo()) return false; cdcUnbegin(); asDiscard(); showToast('Cardio annul&#xE9;, rien n&#x2019;est enregistr&#xE9;'); return true; }
// Durée d'un cardio seul validé = les minutes saisies (une seule série : l'écart entre séries donnerait 1 min)
function cdcSoloMin(){ if(!cdcOn()||!cdcSolo()) return 0; return Math.round(AS.exos.reduce(function(t,x){ return t+((x.sets||[]).length&&x.cardio&&x.cardio.res?x.cardio.res.min||0:0); },0)); }
// Commencer / annuler le début d'un cardio seul : heure de départ + rappel « séance pas faite » du jour, remis comme avant
function cdcBegin(){
  if(!cdcSolo()||AS.startTs) return;
  AS.startTs=Date.now();
  try{ initReminders(); AS.cdRem=DB.reminders.workoutStartedDate||''; if(AS.cdRem!==todayStr()){ DB.reminders.workoutStartedDate=todayStr(); saveDB(); } }catch(e){ console.warn('cdcBegin',e); }
}
function cdcUnbegin(){
  if(!cdcSolo()) return;
  try{ if(AS.cdRem!=null&&DB.reminders&&DB.reminders.workoutStartedDate!==AS.cdRem){ DB.reminders.workoutStartedDate=AS.cdRem; saveDB(); } }catch(e){ console.warn('cdcUnbegin',e); }
  delete AS.cdRem; AS.startTs=null;
}
function cdcEditing(){ return !!(AS&&AS.pend&&AS.pend.editIdx!=null); }
// L'écran cardio est-il affiché ? (exo cardio en cours, hors repos)
function cdcHere(){
  if(!cdcOn()||!AS||AS.step!=='exo'||['intro','work','ask'].indexOf(AS.phase)<0) return false;
  var x=AS.exos&&AS.exos[AS.cur]; return !!x&&exoIsCardio(x.key);
}
function cdcScr(x){
  var c=x.cardio||{}, st=x.cdc;
  if(cdcEditing()&&cardioBlocks(c)) return 'mix';
  if(cdcEditing()) return (c.type==='course'||c.type==='marche')&&!c.plan&&(c.segs||[]).length===1?'libre':'autre';
  if(c.plan&&c.type==='course') return st&&st.fin?'fin':'step';
  if(!st) return x.key==='cardio_liss'?'pick':'autre';
  return st.m==='seche'||st.m==='mix'?st.m:st.m==='course'||st.m==='marche'?'libre':'autre';
}
// Clé d'écran (asRender) : changer d'écran cardio = glissement avant / arrière comme partout ; un bouton = pas d'animation
function cdcKey(){ if(!cdcHere()) return ''; var x=AS.exos[AS.cur]; cardioEnsure(x); var s=cdcScr(x); return '|cd-'+s+(s==='step'&&x.cdc?x.cdc.i||0:'')+(cdcEditing()?'e':''); }
// Quelque chose à perdre : programme lancé, saisie commencée, ou correction d'un cardio seul déjà validé
function cdcHot(x){ return cdcEditing()?cdcSolo():cdcScr(x)==='step'||cdcScr(x)==='fin'||!!(x.cdc&&x.cdc.dirty); }
function cdcHasPrev(x){ return (x.sets||[]).length>0||asPrevExoWithSets()>=0; }
function cdcCanBack(){
  var x=AS.exos[AS.cur]; cardioEnsure(x);
  if(cdcEditing()) return true;
  var s=cdcScr(x); if(s==='pick'||(s==='autre'&&x.key!=='cardio_liss')) return cdcSolo()||cdcHasPrev(x);
  return true;
}
// Retour = l'écran précédent, toujours
function cdcBack(){
  var x=AS.exos[AS.cur], s; if(!x) return; cardioEnsure(x); s=cdcScr(x); _asDir='back';
  if(cdcEditing()){
    if(AS.pend.cd0) x.cardio=JSON.parse(AS.pend.cd0); // la correction non enregistrée est annulée
    if(AS.pend.editIdx>0) AS.pend=asEditPend(x,AS.pend.editIdx-1);
    else if(cdcSolo()||asPrevExoWithSets()<0){ AS.pend=null; _asDir='fwd'; cdcResume(x); return; }
    else asBackToPrevExo();
    asSave(); asRender(); return;
  }
  if(s==='fin'){ delete x.cdc.fin; asSave(); asRender(); return; } // retour au dernier bloc
  if(s==='step'){
    var st=x.cdc||{}, i=st.i||0;
    if(cdcNextIdx(x.cardio.segs,i,-1)>=0){ cdcStepNav(-1); return; }
    if(cdcElapsed(st)<20&&!x.cardio.segs.some(function(b){ return !!b.fb; })) cdcStopPlan(x,{m:'seche'});
    else { cdcAsk(1); return; }
  }
  else if(x.cdc&&x.key==='cardio_liss'){ cdcPick(''); return; }
  else if(cdcSolo()){ cdcToChoose(); return; }
  else if((x.sets||[]).length){ AS.pend=asEditPend(x,x.sets.length-1); AS.phase='ask'; }
  else if(!asBackToPrevExo()) return;
  asSave(); asRender();
}
// Fin d'une correction sans rien changer : on reprend là où la séance en était
function cdcResume(x){
  var nx=asPendingAfter();
  if(x.status==='done'&&nx>=0){ if(AS.restEnd){ AS.phase='exorest'; asSave(); asRender(); } else asGotoNextPending(); return; }
  if(x.status==='done'){ AS.step='end'; AS.phase='intro'; } else { AS.phase='work'; AS.setIdx=asNextSetIdx(x); }
  asSave(); asRender();
}
function cdcStopPlan(x,st){
  var c=x.cardio; delete c.plan; delete c.free; delete c.feel; c.segs=[cardioSegDefault(c.type)]; _cdEdit={};
  if(st) x.cdc=st; else delete x.cdc;
  cdcUnbegin();
}
// Cardio seul → retour à « Quel programme ? » (une préparation neuve : rien n'a été commencé)
function cdcToChoose(){
  var snd=AS.sound; cdcUnbegin(); AS=null; try{ localStorage.removeItem(AS_KEY); }catch(e){}
  _asDir='back'; asOpen(); if(AS&&snd===false){ AS.sound=false; asSave(); asRender(); }
}
// Croix : rien à perdre → on sort tout de suite ; sinon une feuille dit ce qui se passe
function cdcLeave(){ var x=AS.exos[AS.cur]; if(cdcHot(x)) cdcAsk(1); else cdcQuit(); }
function cdcQuit(){ _cdcAskOn=false; cdcUnbegin(); asDiscard(); showToast('Cardio annul&#xE9;, rien n&#x2019;est enregistr&#xE9;'); }
var _cdcAskOn=false;
function cdcAsk(on){ _cdcAskOn=!!on; asRender(); }
function cdcOther(){ var x=AS.exos[AS.cur]; _cdcAskOn=false; _asDir='back'; cdcStopPlan(x,null); delete x.cardio; cardioEnsure(x); asSave(); asRender(); }
function cdcPass(){ _cdcAskOn=false; asSkipExo(); }
function cdcAskHtml(){
  if(!_cdcAskOn) return '';
  var x=AS.exos[AS.cur], ed=cdcEditing();
  return '<div class="cdc-ask" onclick="if(event.target===this)cdcAsk(0)"><div class="cdc-ask-in" role="dialog" aria-modal="true" aria-label="Arr&#xEA;ter ce cardio">'
    +'<b>Arr&#xEA;ter ce cardio&#x202F;?</b><p>Rien ne sera enregistr&#xE9;.</p>'
    +'<button type="button" class="cdc-cta" onclick="cdcAsk(0)">Continuer</button>'
    +(ed||x.key!=='cardio_liss'?'':'<button type="button" class="cdc-gh" onclick="cdcOther()">Choisir un autre cardio</button>')
    +(cdcSolo()?'<button type="button" class="cdc-gh neg" onclick="cdcQuit()">Quitter sans enregistrer</button>'
      :'<button type="button" class="cdc-gh neg" onclick="cdcPass()">Passer le cardio</button>')+'</div></div>';
}
// En-tête : croix (cardio seul, ou séance lancée) · réduire · titre centré · liste des exos (vraie séance) · son
function cdcHeader(x){
  cardioEnsure(x);
  var s=cdcScr(x), solo=cdcSolo(), hot=cdcHot(x), c=x.cardio, st=x.cdc||{}, b=function(on,ic,l){ return '<button class="as-hbtn dac-ib" onclick="'+on+'" aria-label="'+l+'">'+dacI(ic)+'</button>'; };
  var t=cdcEditing()?'Corriger':s==='pick'?'Cardio':s==='seche'||s==='step'||s==='fin'?'Mode s&#xE8;che':s==='mix'?'Marche + course':s==='libre'?(c.type==='marche'?'Marche':'Course'):x.key==='cardio_liss'?'Autre machine':'Cardio';
  var sub=s==='step'||s==='fin'?'s&#xE9;ance '+c.plan.n+' sur '+RUN_PLAN.length:s==='pick'&&!solo?'exercice '+(AS.cur+1)+' sur '+AS.exos.length:'';
  return '<div class="as-hdr dac-hdr cdc-hdr"><div class="as-hdr-left">'
    +(solo&&!hot?b('cdcLeave()','x','Quitter le cardio'):b('asMinimize()','shrink','R&#xE9;duire')+(hot?b('cdcLeave()','x','Arr&#xEA;ter ce cardio'):''))+'</div>'
    +'<div class="as-hdr-mid"><div class="as-hdr-title">'+t+'</div>'+(sub?'<div class="as-hdr-sub">'+sub+'</div>':'')+'</div>'
    +'<div class="as-hdr-right">'+(solo?'':b('asToggleSheet(true)','menu','Liste des exercices'))
    +b('asToggleSound()',AS.sound===false?'mute':'vol',AS.sound===false?'Activer les sons':'Couper les sons')+'</div></div>';
}
// Bulle réduite : le nom du cardio, jamais « exo 1 sur 1 »
function cdcBubble(){
  if(!cdcHere()||!cdcSolo()) return '';
  var x=AS.exos[AS.cur]; cardioEnsure(x); var s=cdcScr(x), c=x.cardio;
  if(s==='step'){ var sh=c.segs.filter(function(b){ return cardioNum(b.min)>0; }), p=sh.indexOf(c.segs[(x.cdc||{}).i||0])+1; return 'Mode s&#xE8;che'+(p>0?' &#xB7; bloc '+p+' sur '+sh.length:''); }
  if(s==='mix') return 'Marche + course &#xE0; enregistrer';
  return s==='libre'?(c.type==='marche'?'Marche':'Course')+' &#xE0; enregistrer':'Cardio &#xE0; lancer';
}

function cdcPanelHtml(x){
  if(!x) return null;
  var c=cardioEnsure(x), editing=cdcEditing(), s;
  if(editing){ if(!AS.pend.cd0) AS.pend.cd0=JSON.stringify(c); }
  else if(c.plan&&c.type==='course'&&(!x.cdc||x.cdc.m!=='seche')) x.cdc={m:'seche',i:cdcFirstOpen(c),t0:Date.now(),pz:0};
  s=cdcScr(x);
  return s==='pick'?cdcPickHtml(x):s==='seche'?cdcSecheHtml(x):s==='step'?cdcStepHtml(x,c,x.cdc):s==='fin'?cdcSecheFinHtml(x,c):s==='mix'?cdcMixHtml(x,c,editing):s==='libre'?cdcLibreHtml(x,c,editing):cdcAutreHtml(x,c,editing);
}
function cdcFirstOpen(c){ var segs=c.segs||[]; for(var i=0;i<segs.length;i++) if(segs[i].k==='r'&&!segs[i].fb) return i; return Math.max(0,segs.length-1); }
function cdcFoot(inner){ return '<div class="cdc-foot">'+inner+'</div>'; }
function cdcBackSq(lbl){ return cdcCanBack()?cdcSq('cdcBack()','back',lbl||'Retour'):''; }
function cdcSq(on,ico,lbl){ return '<button type="button" class="cdc-sq" onclick="'+on+'" aria-label="'+lbl+'">'+cdcIco(ico)+'</button>'; }

function cdcPickHtml(x){
  var rs=runPlanState(), P=RUN_PLAN[rs.n-1], clk=runPlanClock(P.b), tot=Math.round(clk[clk.length-1][1]);
  var B=[
    {n:'Mode s&#xE8;che',m:'s&#xE9;ance '+rs.n+' sur '+RUN_PLAN.length+' &#xB7; '+tot+'&#x202F;min',k:'run',pill:'Programme',r:rs.done?rs.done+' faite'+(rs.done>1?'s':''):'',on:"cdcPick('seche')"},
    {n:'Marche + course',m:'tapis, hors programme',k:'mix',on:"cdcPick('mix')"},
    {n:'Course',m:'tapis ou dehors',k:'sig',on:"cdcPick('course')"},
    {n:'Marche',m:'tapis ou dehors',k:'walk',on:"cdcPick('marche')"}
  ];
  var h='<div class="cdc cdc--pick"><div class="cdc-bands">';
  B.forEach(function(b){
    h+='<button type="button" class="cdc-band cdc-mesh m-'+b.k+'" data-dmesh="'+b.k+'" data-col="'+{run:'#D7F25A',mix:'#FFC247',sig:'#2FE39B',walk:'#3FD9FF'}[b.k]+'" onclick="'+b.on+'"><span class="cdc-band-t"><span class="cdc-bn">'+b.n+'</span><span class="cdc-bm">'+b.m+'</span></span>'
      +'<span class="cdc-br">'+(b.pill?'<span class="cdc-pill">'+b.pill+'</span>':'')+(b.r?'<span>'+b.r+'</span>':'')+'</span></button>';
  });
  h+='</div>'; // lignes d'énergie : dacSeams (app-4), posées après le rendu aux hauteurs réelles
  h+=cdcFoot(cdcBackSq()+'<button type="button" class="cdc-gh" onclick="cdcPick(\'autre\')">Autre machine</button>'+(cdcSolo()?'':'<button type="button" class="cdc-gh" onclick="asSkipExo()">Passer le cardio</button>'));
  return h+'</div>';
}
function cdcPick(m){
  var x=asCardioCur(); if(!x) return;
  var c=x.cardio;
  if(!m){ delete x.cdc; _asDir='back'; }
  else if(m==='seche') x.cdc={m:'seche'};
  else if(m==='mix'){
    var mine=cardioBlocks(c); // revenu sur la même saisie : elle est gardée
    delete c.plan; delete c.out; delete c.dplusM; delete c.vmax;
    if(!mine){ delete c.feel; delete c.rpe; c.segs=cardioMixStart(); c.kmM=null; c.kcalM=null; }
    c.free=1; cardioMixType(c); x.cdc={m:'mix'};
  }
  else if(m==='autre'){
    if(cardioBlocks(c)){ c.segs=[cardioSegDefault(c.type)]; c.kmM=null; }
    x.cdc={m:'autre'}; delete c.plan; delete c.feel; delete c.free;
    // Tapis = les modes Course / Marche ; on ouvre donc sur la dernière autre machine utilisée (ou les paliers déjà saisis)
    if(c.out){ delete c.out; delete c.dplusM; delete c.vmax; c.kmM=null; c.segs=[cardioSegDefault(c.type)]; }
    if(cardioType(c.type).tapis&&(c.segs||[]).length<2){ c.type=cdcLastMachine(x.key); c.segs=[cardioSegDefault(c.type)]; c.kmM=null; }
  }
  else {
    delete c.plan; delete c.feel;
    if(c.type!==m) delete c.rpe;
    else if(c.rpe) c.feel=cdcRpeFeel(c.rpe); // revenu sur la même saisie : l'effort déjà noté compte toujours
    var s0=(c.segs||[])[0];
    if(c.type!==m||(c.segs||[]).length!==1||!s0||s0.k){
      var keep=c.type===m&&s0&&cardioType(m).tapis&&s0.kmh!=null;
      c.segs=[keep?{min:s0.min,kmh:s0.kmh,inc:s0.inc}:cardioSegDefault(m)];
    }
    c.type=m;
    if(m==='course') c.free=1; else delete c.free;
    if(c.out) cdcSyncOut(c); else c.kmM=null;
    x.cdc={m:m};
  }
  asSave(); asRender();
}

function cdcLastMachine(key){
  var logs=DB.logs||[];
  for(var i=0;i<logs.length;i++){ var ex=(logs[i].live&&logs[i].live.exos)||[];
    for(var j=0;j<ex.length;j++) if(ex[j].key===key&&ex[j].cardio&&ex[j].cardio.type&&!cardioType(ex[j].cardio.type).tapis) return ex[j].cardio.type; }
  return 'escalier';
}

// ── 2. Mode sèche : la séance du programme (carte animée, profil de vitesse, tableau des blocs) ──
// Profil de la séance (16/12, Adrien : « le mini graphique n'est pas très joli ») : une courbe de vitesse continue, remplie,
// à la couleur de chaque bloc ; la vitesse au-dessus des courses, la pente au-dessus de la marche inclinée.
var CDC_COL={w:'#DDE1EA',r:'#D7F25A',c:'#3FD9FF'};
function cdcProfSvg(segs){
  var clk=runPlanClock(segs), tot=clk[clk.length-1][1]||1, W=320, H=86, top=Math.max.apply(null,[8].concat(segs.map(function(b){ return cardioNum(b.kmh)||0; }))), n=function(v){ return v.toFixed(1); };
  var y=function(b){ return H-Math.max(.16,Math.min(1,.2+((cardioNum(b.kmh)||0)-4.5)/(top-4.5)*.8))*(H-3); };
  var B=segs.map(function(b,i){ return {b:b,k:b.k||'r',x0:clk[i][0]/tot*W,x1:clk[i][1]/tot*W,y:y(b)}; }).filter(function(q){ return q.x1>q.x0; });
  var d='M0 '+n(B[0].y), g='';
  B.forEach(function(q,i){
    var nx=B[i+1], r=nx?Math.min(9,(q.x1-q.x0)/2,(nx.x1-nx.x0)/2):0, r0=i?Math.min(9,(q.x1-q.x0)/2,(B[i-1].x1-B[i-1].x0)/2):0;
    g+='<stop offset="'+((q.x0+r0)/W).toFixed(4)+'" stop-color="'+CDC_COL[q.k]+'"/><stop offset="'+((q.x1-r)/W).toFixed(4)+'" stop-color="'+CDC_COL[q.k]+'"/>';
    d+=nx?' L'+n(q.x1-r)+' '+n(q.y)+' C'+n(q.x1)+' '+n(q.y)+' '+n(q.x1)+' '+n(nx.y)+' '+n(q.x1+r)+' '+n(nx.y):' L'+W+' '+n(q.y);
  });
  var h='<div class="cdc-prof" aria-hidden="true"><svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none"><defs><linearGradient id="cdcPg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="'+W+'" y2="0">'+g+'</linearGradient>'
    +'<linearGradient id="cdcPf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".78"/><stop offset="1" stop-color="#fff" stop-opacity=".1"/></linearGradient><mask id="cdcPm"><rect width="'+W+'" height="'+H+'" fill="url(#cdcPf)"/></mask></defs>'
    +'<path d="'+d+' V'+H+' H0 Z" fill="url(#cdcPg)" mask="url(#cdcPm)"/><path class="ln" d="'+d+'" fill="none" stroke="url(#cdcPg)"/></svg>';
  B.forEach(function(q){
    if(q.k==='w') return;
    h+='<span class="k-'+q.k+'" style="left:'+((q.x0+q.x1+(q.k==='c'?9:0))/2/W*100).toFixed(2)+'%;bottom:'+((H-q.y)/H*100).toFixed(1)+'%">'+(q.k==='c'?'<svg viewBox="0 0 12 9"><path d="M1 8.2h10V1.4Z"/></svg>'+cardioFr(cardioNum(q.b.inc),1)+'&#x202F;%':cardioFr(cardioNum(q.b.kmh),1))+'</span>';
  });
  return h+'</div>';
}
function cdcSecheHtml(x){
  var rs=runPlanState(), n=rs.n, P=RUN_PLAN[n-1], clk=runPlanClock(P.b), tot=Math.round(clk[clk.length-1][1]), sp=[];
  P.b.forEach(function(b){ if(b.k==='r'&&sp.indexOf(b.kmh)<0) sp.push(b.kmh); });
  var ticks=[]; for(var t=0;t<=tot;t+=5) ticks.push(t);
  var h='<div class="cdc cdc--seche"><div class="cdc-mid">';
  h+='<div class="cdc-shero cdc-mesh m-run" data-dmesh="run"><div class="cdc-shero-top"><span class="cdc-pill dk">S&#xE9;ance '+n+' sur '+RUN_PLAN.length+'</span><span class="cdc-lab">'+tot+'&#x202F;min</span></div>'
    +'<div class="cdc-shero-t">'+P.t+(/min$/.test(P.t)?' de course':'')+'</div>'
    +'<div class="cdc-shero-s">course &#xE0; '+sp.map(function(v){ return cardioFr(v,1); }).join(' &#xB7; ')+'&#x202F;km/h &#xB7; fin en marche inclin&#xE9;e</div>'
    +cdcProfSvg(P.b)
    +'<div class="cdc-axis at">'+ticks.map(function(t,i){ return '<span style="left:'+(t/tot*100).toFixed(2)+'%">'+t+'</span>'; }).join('')+'</div></div>';
  h+='<table class="cdc-ptab"><thead><tr><th>min</th><th><span class="cdc-sr">Bloc</span></th><th>km/h</th><th>pente</th></tr></thead><tbody>';
  P.b.forEach(function(b,i){
    h+='<tr class="k-'+b.k+'"><td>'+Math.round(clk[i][0])+' &#x2192; '+Math.round(clk[i][1])+'</td><td class="nm"><b>'+RUN_BLOCK_LBL[b.k]+'</b><span>'+b.min+'&#x202F;min</span></td>'
      +'<td class="v">'+cardioFr(b.kmh,1)+'</td><td class="v">'+b.inc+'&#x202F;%</td></tr>';
  });
  h+='</tbody></table></div>';
  h+=cdcFoot(cdcBackSq('Retour aux modes')+'<button type="button" class="cdc-cta" onclick="cdcSecheGo('+n+')">Faire cette s&#xE9;ance</button>');
  return h+'</div>';
}
function cdcSecheGo(n){
  var x=asCardioCur(); if(!x) return;
  x.cdc={m:'seche',i:0,t0:Date.now(),pz:0,els:[]};
  cdcBegin();
  asRunPlanLoad(n);
}

// ── 3. Bloc en cours : barre des blocs, compteur du bloc dans un anneau, km/h et pente en gros, « Ensuite » ──
function cdcElapsed(st){ var now=Date.now(); return Math.max(0,((st.pz||now)-(st.t0||now))/1000); }
function cdcNextIdx(segs,i,d){ var j=i+d; while(j>=0&&j<segs.length&&!(cardioNum(segs[j].min)>0)) j+=d; return j>=0&&j<segs.length?j:-1; }
var CDC_RING=603.19; // 2π × 96
function cdcStepNums(x){
  var c=x.cardio, st=x.cdc||{}, segs=c.segs||[], i=Math.min(st.i||0,segs.length-1), s=segs[i]||{}, clk=runPlanClock(segs);
  var sec=Math.round((cardioNum(s.min)||0)*60), el=Math.min(sec,cdcElapsed(st)), tot=Math.round(clk[clk.length-1][1]*60);
  var done=Math.round(clk[i][0]*60+el);
  return {i:i,sec:sec,left:sec-el,done:done,rest:Math.max(0,tot-done)};
}
function cdcStepHtml(x,c,st){
  var segs=c.segs, N=cdcStepNums(x), i=N.i, s=segs[i], k=s.k||'r', nx=cdcNextIdx(segs,i,1);
  var shown=segs.filter(function(b){ return cardioNum(b.min)>0; }), pos=shown.indexOf(s)+1;
  var runs=segs.filter(function(b){ return b.k==='r'; }), rated=runs.filter(function(b){ return !!b.fb; }).length;
  var off=(CDC_RING*(N.sec?1-N.left/N.sec:1)).toFixed(1), ed=!!_cdEdit[i];
  var h='<div class="cdc cdc--step k-'+k+'"><div class="cdc-mid">';
  h+='<div class="cdc-blocks" aria-hidden="true">'+segs.map(function(b,j){ var m=cardioNum(b.min)||0;
    return m?'<i class="'+(j<i?'d':j===i?'c':'k-'+(b.k||'r'))+'" style="flex:'+m+'"></i>':''; }).join('')+'</div>';
  h+='<div class="cdc-axis"><span id="cdcDoneT">'+cdcMmss(N.done)+' faites</span><span>bloc '+pos+' sur '+shown.length+'</span><span id="cdcLeftT">'+cdcMmss(N.rest)+' restantes</span></div>';
  h+='<div class="cdc-center"><div class="cdc-kind">'+RUN_BLOCK_LBL[k]+'</div>'
    +'<div class="cdc-ring'+(N.left<=0?' over':'')+'" id="cdcRing"><svg viewBox="0 0 220 220" aria-hidden="true"><circle class="bg" cx="110" cy="110" r="96"/><circle class="fg" id="cdcRg" cx="110" cy="110" r="96" stroke-dasharray="'+CDC_RING+'" stroke-dashoffset="'+off+'"/></svg>'
    +'<div class="in"><b id="cdcRt">'+cdcMmss(N.left)+'</b><span id="cdcRs">'+(N.left<=0?'bloc termin&#xE9;':'sur '+cdcMmss(N.sec))+'</span></div></div>'
    +'<div class="cdc-speed"><b>'+cardioFr(cardioNum(s.kmh),1)+'</b><small>km/h</small><i></i><b>'+cardioFr(cardioNum(s.inc),1)+'</b><small>% de pente</small></div></div>';
  if(k==='r') h+='<div class="cdc-feel" role="group" aria-label="Ressenti de ce bloc de course">'+RUN_FEELS.map(function(f){
      return '<button type="button" class="cdc-bf f-'+f.v+(s.fb===f.v?' on':'')+'" aria-pressed="'+(s.fb===f.v)+'" onclick="asRunBlockFeel('+i+',\''+f.v+'\')">'+f.lbl+'</button>'; }).join('')+'</div>';
  else h+='<div class="cdc-feel" aria-hidden="true"></div>'; // même hauteur : l'anneau ne bouge pas d'un bloc à l'autre
  h+='<div class="cdc-acts"><button type="button" aria-expanded="'+ed+'" onclick="asRunStepEdit('+i+')">'+(ed?'Fermer':'Ajuster ce bloc')+'</button>'
    +(k==='c'?'<button type="button" onclick="cdcSkipCool()">Passer la marche de fin</button>':'')+'</div>';
  if(ed) h+='<div class="cdc-sfl cdc-edit">'+cdcFld(i,'min','Dur&#xE9;e','min',s.min,'decimal',1)+cdcFld(i,'kmh','Vitesse','km/h',s.kmh,'decimal',1)+cdcFld(i,'inc','Pente','%',s.inc,'decimal',1)+'</div>';
  else if(nx>=0){ var b=segs[nx];
    h+='<div class="cdc-nx"><span class="cdc-lab">Ensuite<b>'+RUN_BLOCK_LBL[b.k||'r']+' &#xB7; '+cardioFr(cardioNum(b.min),1)+'&#x202F;min</b></span><span class="cdc-nx-v">'+cardioFr(cardioNum(b.kmh),1)+'&#x202F;km/h &#xB7; '+cardioFr(cardioNum(b.inc),1)+'&#x202F;%</span></div>';
  } else h+='<div class="cdc-nx"><span class="cdc-lab">Ensuite<b>Fin de la s&#xE9;ance</b></span><span class="cdc-nx-v">'+rated+'/'+runs.length+' bloc'+(runs.length>1?'s':'')+' not&#xE9;'+(runs.length>1?'s':'')+'</span></div>';
  h+='</div>';
  h+=cdcFoot(cdcBackSq(i?'Bloc pr&#xE9;c&#xE9;dent':'Revenir &#xE0; la s&#xE9;ance')+cdcSq('cdcPause()',st.pz?'play':'pause',st.pz?'Reprendre':'Pause')
    +(nx>=0?'<button type="button" class="cdc-cta'+(k==='r'&&!s.fb?' wait':'')+'" onclick="cdcStepNav(1)">Bloc suivant</button>':'<button type="button" class="cdc-cta" onclick="cdcSecheFin()">Course termin&#xE9;e</button>'));
  cdcTimer();
  return h+'</div>';
}
function cdcTimer(){ if(!_cdcIv&&typeof setInterval==='function') _cdcIv=setInterval(cdcTick,1000); }
function cdcTick(){
  var rt=typeof document!=='undefined'&&document.getElementById('cdcRt'), x=rt&&asCardioCur();
  var ov=rt&&document.getElementById('asOverlay'); // écran réduit : le minuteur s'arrête, asShowOverlay le relance avec le bon temps
  if(!rt||!x||!x.cdc||(ov&&!ov.classList.contains('open'))){ clearInterval(_cdcIv); _cdcIv=null; return; }
  var N=cdcStepNums(x), g=document.getElementById('cdcRg'), ring=document.getElementById('cdcRing'), rs=document.getElementById('cdcRs');
  rt.textContent=cdcMmss(N.left);
  if(g) g.setAttribute('stroke-dashoffset',(CDC_RING*(N.sec?1-N.left/N.sec:1)).toFixed(1));
  if(ring) ring.classList.toggle('over',N.left<=0);
  if(rs) rs.textContent=N.left<=0?'bloc terminé':'sur '+cdcMmss(N.sec);
  var a=document.getElementById('cdcDoneT'), b=document.getElementById('cdcLeftT');
  if(a) a.textContent=cdcMmss(N.done)+' faites'; if(b) b.textContent=cdcMmss(N.rest)+' restantes';
}
function cdcStepNav(d){
  var x=asCardioCur(); if(!x||!x.cdc||!x.cardio.plan) return;
  var c=x.cardio, st=x.cdc, i=Math.min(st.i||0,c.segs.length-1), s=c.segs[i], el=Math.min(cdcElapsed(st),Math.round((cardioNum(s&&s.min)||0)*60));
  if(d>0){
    if(s&&s.k==='r'&&!s.fb){ showToast('Note ce bloc de course d\'abord (facile, correct, dur ou pas tenu)'); return; }
    var j=cdcNextIdx(c.segs,i,1); if(j<0) return; st.i=j;
  } else { var p=cdcNextIdx(c.segs,i,-1); if(p<0) return; _asDir='back'; st.i=p; }
  // Chaque bloc garde son temps : revenir en arrière par erreur ne remet pas le compteur à zéro
  st.els=st.els||[]; st.els[i]=el; st.t0=Date.now()-(st.els[st.i]||0)*1000; st.pz=0; _cdEdit={};
  asSave(); asRender();
}
function cdcPause(){
  var x=asCardioCur(); if(!x||!x.cdc) return; var st=x.cdc, now=Date.now();
  if(st.pz){ st.t0=(st.t0||now)+(now-st.pz); st.pz=0; } else st.pz=now;
  asSave(); asRender();
}
function cdcSkipCool(){ var x=asCardioCur(); if(!x||!x.cardio.plan) return; asRunSkipCool(true); cdcSecheFin(); }
// 22/12 (Adrien, après la séance 2 du mode sèche : « ça m'a pas proposé les infos de la machine ») : fin du programme =
// un dernier écran avant l'enregistrement — distance, calories et FC affichées par le tapis (elles priment sur l'estimation),
// puis la douleur éventuelle (zone + courbature ou douleur), comme en saisie libre.
function cdcSecheFin(){
  var x=asCardioCur(); if(!x||!x.cardio.plan) return;
  if(!runPlanFeel(x.cardio)){ showToast('Note chaque bloc de course (facile, correct, dur ou pas tenu) &#x1F447;'); return; }
  if(!x.cdc) x.cdc={m:'seche'};
  x.cdc.fin=1; asSave(); asRender();
}
function cdcSecheFinHtml(x,c){
  var h='<div class="cdc cdc--libre cdc--fin"><div class="cdc-mid">';
  h+='<div class="cdc-sum" id="cdcSum">'+cdcSumHtml(c)+'</div>';
  h+='<div class="cdc-lh">Affich&#xE9; par le tapis <span>facultatif</span></div><div class="cdc-sfl">'+cdcFld(-1,'kmM','Distance','km',c.kmM,'decimal')+cdcFld(-1,'kcalM','Calories','kcal',c.kcalM,'numeric')+cdcFld(-1,'hr','FC moy.','bpm',c.hr,'numeric')+'</div>';
  h+=cdcPainHtml(c)+'</div>';
  return h+cdcFoot(cdcBackSq('Revenir au dernier bloc')+'<button type="button" id="cdcSave" class="cdc-cta" onclick="asCardioDone()">Enregistrer</button>');
}

// ── 4. Saisie libre : tapis ou dehors, durée / distance / allure en gros, champs tapis ou Strava, effort perçu, douleur ──
function cdcFld(i,f,lbl,unit,val,mode,live){
  var id='cdc-'+(i<0?'x':i)+'-'+f;
  return '<label class="cdc-f" for="'+id+'"><span class="cdc-lab">'+lbl+'</span><span class="cdc-fv"><input id="'+id+'" type="text" inputmode="'+mode+'" autocomplete="off" placeholder="&#x2014;" value="'+(val==null?'':String(Math.round(val*100)/100).replace('.',','))+'" oninput="cdcInput('+i+',\''+f+'\',this.value)"'+(live?' onchange="asCardioChanged()"':'')+'>'
    +(unit?'<small>'+unit+'</small>':'')+'</span></label>';
}
function cdcCalc(id,lbl,val,unit){ return '<div class="cdc-f is-calc"><span class="cdc-lab">'+lbl+'</span><span class="cdc-fv"><b id="'+id+'">'+val+'</b><small>'+unit+'</small></span></div>'; }
function cdcPaceTxt(r){ if(!r.km||!r.min) return '&#x2014;'; var p=Math.round(r.min*60/r.km); return Math.floor(p/60)+':'+String(p%60).padStart(2,'0'); }
function cdcLibreHtml(x,c,editing){
  var walk=c.type==='marche', out=!!c.out, s=c.segs[0], r=cardioCalc(c,getProfileBodyWeight()), feel=c.feel||(editing?(x.sets[AS.pend.editIdx]||{}).feel:null);
  var h='<div class="cdc cdc--libre'+(walk?' cdc--walk':'')+'"><div class="cdc-mid">';
  h+='<div class="cdc-seg" role="group" aria-label="O&#xF9;"><button type="button" class="'+(out?'':'on')+'" aria-pressed="'+!out+'" onclick="cdcWhere(0)">Tapis</button><button type="button" class="'+(out?'on':'')+'" aria-pressed="'+out+'" onclick="cdcWhere(1)">Dehors</button></div>';
  h+='<div class="cdc-sfl main">'+cdcFld(0,'min','Dur&#xE9;e','min',s.min,'decimal')
    +(out?cdcFld(-1,'kmM','Distance','km',c.kmM,'decimal'):cdcCalc('cdcKm','Distance',r.km?cardioFr(r.km,2):'&#x2014;','km'))
    +cdcCalc('cdcPace','Allure',cdcPaceTxt(r),'/km')+'</div>';
  h+='<div class="cdc-lh">'+(out?'Strava':'D&#xE9;tails')+' <span>facultatif</span></div><div class="cdc-sfl">'
    +(out?cdcFld(-1,'dplusM','D&#xE9;nivel&#xE9;','m',c.dplusM,'numeric')+cdcFld(-1,'vmax','Vit. max','km/h',c.vmax,'decimal')
         :cdcFld(0,'kmh','Vitesse','km/h',s.kmh,'decimal')+cdcFld(0,'inc','Pente','%',s.inc,'decimal'))
    +cdcFld(-1,'hr','FC moy.','bpm',c.hr,'numeric')+cdcFld(-1,'hrMax','FC max','bpm',c.hrMax,'numeric')
    +cdcFld(-1,'cad','Cadence','pas/min',c.cad,'numeric')+cdcFld(-1,'kcalM','Calories','kcal',c.kcalM,'numeric')+'</div>';
  h+=cdcEffortHtml(c)+'</div>';
  var ok=feel&&r.min>0;
  h+=cdcFoot(cdcBackSq(editing?'Annuler la correction':'Retour aux modes')+cdcSaveBtn(ok,editing));
  return h+'</div>';
}
function cdcSaveBtn(ok,editing){ return '<button type="button" id="cdcSave" class="cdc-cta'+(ok?'':' wait')+'" onclick="asCardioDone()">'+(editing?'Enregistrer la correction':'Enregistrer')+'</button>'; }
function cdcEffortHtml(c){
  var h='<div class="cdc-lh">Effort per&#xE7;u</div><div class="cdc-rpe cd-feels" role="group" aria-label="Effort per&#xE7;u de 1 &#xE0; 10">';
  for(var v=1;v<=10;v++) h+='<button type="button" class="'+(v<=3?'f-facile':v<=6?'f-ok':v<=8?'f-dur':'f-echec')+(c.rpe===v?' on':'')+'" aria-pressed="'+(c.rpe===v)+'" onclick="cdcRpe('+v+')">'+v+'</button>';
  return h+'</div>'+cdcPainHtml(c);
}
function cdcPainHtml(c){
  var h='<div class="cdc-lh">Douleur</div><div class="cdc-pain" role="group" aria-label="Douleur">';
  CDC_PAINS.forEach(function(p){ var on=(c.pain||'')===p[0];
    h+='<button type="button" class="'+(on?(p[0]?'hurt':'on'):'')+'" aria-pressed="'+on+'" onclick="cdcPain(\''+p[0]+'\')">'+p[1]+'</button>'; });
  h+='</div>';
  // 20/12 (Adrien) : courbature / crampe ≠ douleur de blessure ; la réponse remplit aussi la question de fin de séance
  if(c.pain) h+='<div class="cdc-lh">C\'est plut&#xF4;t&#x2026;</div><div class="cdc-pain" role="group" aria-label="Type de douleur">'
    +[['courb','Courbature ou crampe'],['bless','Douleur (tendon, articulation)']].map(function(k){ var on=c.painK===k[0];
      return '<button type="button" class="'+(on?(k[0]==='bless'?'hurt':'on'):'')+'" aria-pressed="'+on+'" onclick="cdcPainK(\''+k[0]+'\')">'+k[1]+'</button>'; }).join('')+'</div>';
  return h;
}

// ── 4 bis. Marche + course sur tapis, hors programme (17/12) : une ligne par bloc, puis ce que la machine affiche ──
function cdcMixFld(i,f,lbl,v){
  return '<input id="cdc-'+i+'-'+f+'" type="text" inputmode="decimal" autocomplete="off" placeholder="&#x2014;" aria-label="'+lbl+'" value="'+(v==null?'':String(v).replace('.',','))+'" oninput="cdcInput('+i+',\''+f+'\',this.value)">';
}
function cdcMixBar(c){ return c.segs.map(function(s){ var m=cardioNum(s.min)||0; return m?'<i class="'+(s.k==='r'?'c':'')+'" style="flex:'+m+'"></i>':''; }).join(''); }
// ── 20/12 (Adrien : « quand je fais à la main je suis dans le vide : si j'ai 10, 15 ou 20 min, dis-moi quoi faire pour suivre ton
// programme ») : repère en haut de « Marche + course ». Il reprend la séance en cours du mode sèche (durée des blocs de course, vitesse),
// la fait tenir dans le temps choisi, et remplit les blocs d'un toucher. Course à 1 % de pente (comme dehors : la pente en courant
// charge surtout les mollets) ; la pente, c'est pour la marche.
function cdcLastRunKmh(){
  var best=0, last=null;
  (DB.logs||[]).forEach(function(l){ ((l.live&&l.live.exos)||[]).forEach(function(x){ var c=x.cardio; if(!c||c.type!=='course'||!(x.sets||[]).length) return;
    var rs=(c.segs||[]).filter(function(g){ return g.k==='r'&&cardioNum(g.kmh)>0; }); if(rs.length&&(!last||(l.date+(l.time||''))>last)){ last=l.date+(l.time||''); best=Math.max.apply(null,rs.map(function(g){ return cardioNum(g.kmh); })); } }); });
  return best;
}
function cdcMixPlan(T){
  var rs=runPlanState(), P=RUN_PLAN[rs.n-1], runs=P.b.filter(function(b){ return b.k==='r'; });
  var runMin=runs.reduce(function(a,b){ return a+b.min; },0), b0=runs[0].min, kmh=Math.max.apply(null,runs.map(function(b){ return b.kmh; }));
  var lk=cdcLastRunKmh(); if(lk>kmh) kmh=Math.min(lk,kmh+0.5); // tu cours déjà plus vite : on garde ton allure, +0,5 au plus
  var avail=T-4, n=Math.max(1,Math.round((avail+2)/(b0+2)));
  var b=Math.min(b0,Math.floor(((avail-2*(n-1))/n)*2)/2, runMin); if(b<2){ n=1; b=Math.min(b0,avail); }
  var segs=[{k:'w',min:2,kmh:5.5,inc:1}];
  for(var i=0;i<n;i++){ if(i) segs.push({k:'w',min:2,kmh:5.5,inc:1}); segs.push({k:'r',min:b,kmh:kmh,inc:1}); }
  var used=segs.reduce(function(a,g){ return a+g.min; },0); segs.push({k:'w',min:Math.max(2,T-used),kmh:5,inc:T-used>3?8:3});
  return {segs:segs,n:n,b:b,kmh:kmh,step:rs.n};
}
// 3 façons de remplir le temps (20/12, Adrien : « propose-moi des séances prêtes selon si j'ai mal au mollet, si j'ai envie de pente ») :
// course facile (le cœur de la sèche) · fractionné (court et intense) · marche inclinée (zéro impact). Une douleur au mollet, au tibia ou
// à la cheville dans les 3 derniers jours propose d'office la marche inclinée.
var CDC_VAR=[['run','Course facile','Courir longtemps, assez doucement pour pouvoir parler&#x202F;: c\'est ce qui br&#xFB;le le plus de gras sans te casser. Tout tenu sans t\'arr&#xEA;ter = +1&#x202F;min la prochaine fois.'],
  ['hiit','Fractionn&#xE9;','1&#x202F;min vite, 2&#x202F;min de marche. Court et dur&#x202F;: une fois par semaine maximum, jamais la veille des jambes.'],
  ['walk','Marche inclin&#xE9;e','Z&#xE9;ro impact, pour les jours o&#xF9; mollets ou tibias tirent. 30&#x202F;min &#xE0; 10&#x202F;% br&#xFB;lent presque autant que 20&#x202F;min de course.']];
function cdcLegSore(){
  var lim=rankAddDays(todayStr(),-3), hit=false;
  (DB.logs||[]).forEach(function(l){ if(!l||(l.date||'')<lim) return; ((l.live&&l.live.exos)||[]).forEach(function(x){ var z=x.cardio&&x.cardio.pain; if(z&&/^(mollet|tibia|cheville|achille)/.test(z)) hit=true; }); });
  return hit;
}
function cdcMixVar(x){ var v=x&&x.cdc&&x.cdc.v; if(!v){ v=cdcLegSore()?'walk':'run'; if(x&&x.cdc) x.cdc.v=v; } return v; }
function cdcMixPlanV(T,v){
  if(v==='walk'){ return {segs:[{k:'w',min:2,kmh:5,inc:3},{k:'w',min:Math.max(1,T-4),kmh:5.5,inc:10},{k:'w',min:2,kmh:5,inc:3}]}; }
  if(v==='hiit'){
    var p=cdcMixPlan(T), fast=Math.round((p.kmh+1.5)*2)/2, n=Math.max(2,Math.floor((T-5)/3)), segs=[{k:'w',min:3,kmh:5.5,inc:1}];
    for(var i=0;i<n;i++) segs.push({k:'r',min:1,kmh:fast,inc:1},{k:'w',min:2,kmh:5.5,inc:1});
    var used=segs.reduce(function(a,g){ return a+g.min; },0); if(T-used>0) segs.push({k:'w',min:T-used,kmh:5,inc:3});
    return {segs:segs};
  }
  return cdcMixPlan(T);
}
function cdcMixPlanHtml(c){
  if((c.segs||[]).some(function(g){ return g.k==='r'&&g.fb; })) return '';
  var x=asCardioCur(), v=cdcMixVar(x), p=cdcMixPlan(20), f=function(n){ return String(n).replace('.',','); }, V=CDC_VAR.find(function(o){ return o[0]===v; })||CDC_VAR[0];
  var sub=v==='run'?'mode s&#xE8;che, s&#xE9;ance '+p.step+' &#xB7; '+f(p.kmh)+'&#x202F;km/h, pente 1&#x202F;%':v==='hiit'?'vite &#xE0; '+f(Math.round((p.kmh+1.5)*2)/2)+'&#x202F;km/h, pente 1&#x202F;%':'5,5&#x202F;km/h, pente 10&#x202F;%';
  return '<div class="cdc-plan-q"><div class="cdc-lh">S&#xE9;ance pr&#xEA;te <span>'+sub+'</span></div>'
    +'<div class="cdc-pain" role="group" aria-label="Type de s&#xE9;ance">'+CDC_VAR.map(function(o){ var on=o[0]===v; return '<button type="button" class="'+(on?'on':'')+'" aria-pressed="'+on+'" onclick="cdcMixSetV(\''+o[0]+'\')">'+o[1]+'</button>'; }).join('')+'</div>'
    +'<div class="cdc-pain cdc-plan-tm" role="group" aria-label="Temps disponible">'+[10,15,20,25,30].map(function(t){ return '<button type="button" onclick="cdcMixLoad('+t+')">'+t+'&#x202F;min</button>'; }).join('')+'</div>'
    +'<p class="cdc-plan-t">'+(v==='walk'&&cdcLegSore()?'Mollet ou tibia not&#xE9; ces 3 derniers jours&#x202F;: on marche. ':'')+V[2]+' Touche ton temps&#x202F;: les blocs se remplissent.</p></div>';
}
function cdcMixSetV(v){ var x=asCardioCur(); if(!x) return; if(!x.cdc) x.cdc={m:'mix'}; x.cdc.v=v; asSave(); asRender(); }
function cdcMixLoad(T){
  var x=asCardioCur(); if(!x) return; var c=x.cardio;
  if((c.segs||[]).length>1&&x.cdc&&x.cdc.dirty&&!confirm('Remplacer tes blocs par la s\u00E9ance de '+T+' min ?')) return;
  c.segs=cdcMixPlanV(T,cdcMixVar(x)).segs; cardioMixType(c); if(c.type==='course') c.free=1; else delete c.free; cdcDirty(x); asSave(); asRender();
}
function cdcMixHtml(x,c,editing){
  var r=cardioCalc(c,getProfileBodyWeight()), feel=c.feel||(editing?(x.sets[AS.pend.editIdx]||{}).feel:null), many=c.segs.length>1;
  var h='<div class="cdc cdc--libre cdc--mix"><div class="cdc-mid">'+(editing?'':cdcMixPlanHtml(c))+'<div class="cdc-blocks" id="cdcMixBar" aria-hidden="true">'+cdcMixBar(c)+'</div>';
  h+='<div class="cdc-mx hd" aria-hidden="true"><span></span><span>min</span><span>km/h</span><span>pente %</span><span></span></div>';
  c.segs.forEach(function(s,i){ var k=s.k==='r'?'r':'w', n=RUN_BLOCK_LBL[k]+', bloc '+(i+1);
    h+='<div class="cdc-mx k-'+k+'"><b>'+RUN_BLOCK_LBL[k]+'</b>'+cdcMixFld(i,'min','Dur&#xE9;e, '+n,s.min)+cdcMixFld(i,'kmh','Vitesse, '+n,s.kmh)+cdcMixFld(i,'inc','Pente, '+n,s.inc)
      +(many?'<button type="button" onclick="cdcDelSeg('+i+')" aria-label="Retirer '+n+'">'+cdcIco('x')+'</button>':'<span></span>')+'</div>'; });
  h+='<div class="cdc-acts"><button type="button" onclick="cdcMixAdd(\'w\')">'+cdcIco('plus')+'Marche</button><button type="button" onclick="cdcMixAdd(\'r\')">'+cdcIco('plus')+'Course</button></div>';
  h+='<div class="cdc-sum" id="cdcSum">'+cdcSumHtml(c)+'</div>';
  h+='<div class="cdc-lh">Affich&#xE9; par la machine <span>facultatif</span></div><div class="cdc-sfl">'+cdcFld(-1,'kmM','Distance','km',c.kmM,'decimal')+cdcFld(-1,'kcalM','Calories','kcal',c.kcalM,'numeric')+cdcFld(-1,'hr','FC moy.','bpm',c.hr,'numeric')+'</div>';
  h+=cdcEffortHtml(c)+'</div>';
  return h+cdcFoot(cdcBackSq(editing?'Annuler la correction':'Retour aux modes')+cdcSaveBtn(feel&&r.min>0,editing))+'</div>';
}
// Sert aussi au design Graphite : des paliers de course libre déjà saisis deviennent des blocs de course
function cdcMixAdd(k){
  var x=asCardioCur(); if(!x) return; var c=x.cardio;
  c.segs.forEach(function(s){ if(!s.k) s.k='r'; });
  c.segs.push(cardioMixSeg(k,c.segs)); cardioMixType(c); if(c.type==='course') c.free=1;
  cdcDirty(x); asSave(); asRender();
}
// Dehors : la distance (Strava) est la référence ; la vitesse du palier en est déduite, pour que cardioCalc,
// le résumé et l'export lisent la bonne distance et la bonne allure sans rien changer à leur calcul.
function cdcSyncOut(c){
  var s=c.segs&&c.segs[0]; if(!s) return;
  var m=cardioNum(s.min), km=cardioNum(c.kmM);
  s.inc=0; s.kmh=m>0&&km>0?km*60/m:0;
}
function cdcInput(i,f,v){
  var x=asCardioCur(); if(!x) return;
  var c=x.cardio, n=cardioNum(v), val=n==null?null:Math.max(0,n);
  if(i<0) c[f]=val; else if(c.segs[i]) c.segs[i][f]=val;
  if(c.out) cdcSyncOut(c);
  cdcDirty(x); asSave(); cdcRefresh(x);
}
// Mise à jour sans re-rendu (le clavier reste ouvert)
function cdcRefresh(x){
  var c=x.cardio, r=cardioCalc(c,getProfileBodyWeight()), km=document.getElementById('cdcKm'), pc=document.getElementById('cdcPace'), b=document.getElementById('cdcSave');
  if(km) km.innerHTML=r.km?cardioFr(r.km,2):'&#x2014;';
  if(pc) pc.innerHTML=cdcPaceTxt(r);
  var mb=document.getElementById('cdcMixBar'); if(mb) mb.innerHTML=cdcMixBar(c);
  var sm=document.getElementById('cdcSum'); if(sm) sm.innerHTML=cdcSumHtml(c);
  var editing=AS.pend&&AS.pend.editIdx!=null, feel=c.feel||(editing?(x.sets[AS.pend.editIdx]||{}).feel:null);
  if(b&&!c.plan) b.classList.toggle('wait',!(feel&&r.min>0)); // programme : le ressenti vient des blocs
}
function cdcWhere(out){
  var x=asCardioCur(); if(!x) return;
  var c=x.cardio, s=c.segs[0];
  if(out&&!c.out){ var r=cardioCalc(c,getProfileBodyWeight()); c.out=1; c.kmM=r.km||null; cdcSyncOut(c); }
  else if(!out&&c.out){
    var d=cardioSegDefault(c.type); delete c.out; delete c.dplusM; delete c.vmax; c.kmM=null;
    if(s){ s.kmh=cardioNum(s.kmh)>0?Math.round(s.kmh*10)/10:d.kmh; s.inc=d.inc; }
  }
  asSave(); asRender();
}
function cdcRpeFeel(v){ return v<=3?'facile':v<=6?'ok':'dur'; }
function cdcDirty(x){ if(x&&x.cdc) x.cdc.dirty=1; } // une saisie a commencé : la croix demande avant de tout effacer
// Effort perçu 1-10 → le ressenti habituel de la série (1-3 facile · 4-6 correct · 7-10 dur), que asCardioDone exige
function cdcRpe(v){
  var x=asCardioCur(); if(!x) return;
  x.cardio.rpe=v; x.cardio.feel=cdcRpeFeel(v);
  cdcDirty(x); asSave(); asRender();
}
function cdcPainK(k){ var x=asCardioCur(); if(!x) return; x.cardio.painK=x.cardio.painK===k?undefined:k; cdcDirty(x); asSave(); asRender(); }
function cdcPain(z){
  var x=asCardioCur(); if(!x) return;
  if(z) x.cardio.pain=z; else { delete x.cardio.pain; delete x.cardio.painK; }
  cdcDirty(x);
  asSave(); asRender();
}

// ── 5. Autre machine : machine, paliers (− valeur +), résumé, ce que la machine affiche, ressenti. Sert aussi à l'exo
// rameur et à la correction d'un cardio à plusieurs blocs. Même logique et mêmes champs que le panneau d'origine. ──
function cdcLen(v){ v=String(v==null?'':v); return Math.max(1,v.replace(/[.,]/g,'').length+(/[.,]/.test(v)?.45:0)); } // largeur du champ en chiffres (la virgule est étroite)
function cdcStp(i,f,lbl,unit,val){
  var id='cdc-'+i+'-'+f, v=val==null?'':String(val).replace('.',',');
  return '<div class="cdc-row"><label for="'+id+'">'+lbl+'</label><div class="cdc-stp"><button type="button" onclick="cdcStepVal('+i+',\''+f+'\',-1)" aria-label="Moins, '+lbl+'">'+cdcIco('minus')+'</button>'
    +'<span class="cdc-fv"><input id="'+id+'" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="'+v+'" style="--n:'+cdcLen(v)+'" oninput="this.style.setProperty(\'--n\',cdcLen(this.value));cdcInput('+i+',\''+f+'\',this.value)">'+(unit?'<small>'+unit+'</small>':'')+'</span>'
    +'<button type="button" onclick="cdcStepVal('+i+',\''+f+'\',1)" aria-label="Plus, '+lbl+'">'+cdcIco('plus')+'</button></div></div>';
}
function cdcStepVal(i,f,d){
  var x=asCardioCur(), s=x&&x.cardio.segs[i]; if(!s) return;
  var k=f==='kmh'?.5:1, v=Math.max(0,Math.round(((cardioNum(s[f])||0)+d*k)*10)/10), el=document.getElementById('cdc-'+i+'-'+f);
  if(el){ el.value=String(v).replace('.',','); el.style.setProperty('--n',cdcLen(v)); }
  cdcInput(i,f,v);
}
function cdcSumHtml(c){
  var t=cardioType(c.type), r=cardioCalc(c,getProfileBodyWeight()), ex=cardioNum(c.kcalM)>0, a=[[cardioFr(r.min,1),'min','Dur&#xE9;e']];
  if(r.km) a.push([cardioFr(r.km,2),'km','Distance']);
  if(t.tapis) a.push([r.dplus,'m','D&#xE9;nivel&#xE9;']);
  a.push([(ex?'':'&#x2248;&#x202F;')+r.kcal,'kcal','Calories']);
  return a.map(function(q){ return '<div><b>'+q[0]+'<small>'+q[1]+'</small></b><span>'+q[2]+'</span></div>'; }).join('');
}
function cdcAutreHtml(x,c,editing){
  var t=cardioType(c.type), feel=c.feel||(editing?(x.sets[AS.pend.editIdx]||{}).feel:null), r=cardioCalc(c,getProfileBodyWeight()), many=c.segs.length>1;
  var ord=['escalier','velo','rameur','elliptique','marche','course'];
  var h='<div class="cdc cdc--autre"><div class="cdc-mid"><div class="cdc-mach" role="group" aria-label="Machine">';
  ord.forEach(function(id){ var m=cardioType(id), on=id===c.type;
    h+='<button type="button" class="'+(on?'on':'')+'" aria-pressed="'+on+'" onclick="cdcMach(\''+id+'\')">'+cdcIco(id)+'<span>'+(m.tapis?m.name.replace(' tapis',''):m.name)+'</span></button>'; });
  h+='</div><div class="cdc-pals">';
  c.segs.forEach(function(s,i){
    h+='<div class="cdc-pal">';
    if(many) h+='<div class="cdc-pal-h"><span>'+(s.k?RUN_BLOCK_LBL[s.k]:'Palier '+(i+1))+'</span><button type="button" onclick="cdcDelSeg('+i+')" aria-label="Retirer le palier '+(i+1)+'">'+cdcIco('x')+'</button></div>';
    h+=cdcStp(i,'min','Dur&#xE9;e','min',s.min)+(t.tapis?cdcStp(i,'kmh','Vitesse','km/h',s.kmh)+cdcStp(i,'inc','Pente','%',s.inc):cdcStp(i,'lvl',t.lvl,'',s.lvl))+'</div>';
  });
  h+='</div><div class="cdc-acts"><button type="button" onclick="cdcAddSeg()">Ajouter un palier</button>'+(!editing&&!cdcSolo()&&x.key!=='cardio_liss'?'<button type="button" onclick="asSkipExo()">Passer le cardio</button>':'')+'</div>';
  h+='<div class="cdc-sum" id="cdcSum">'+cdcSumHtml(c)+'</div><div class="cdc-mus">'+cardioMusTxt(c.type)+'</div>';
  h+='<div class="cdc-lh">Affich&#xE9; par la machine <span>facultatif</span></div><div class="cdc-sfl'+(t.tapis?' two':'')+'">'+cdcFld(-1,'kcalM','Calories','kcal',c.kcalM,'numeric')
    +cdcFld(-1,'hr','FC moy.','bpm',c.hr,'numeric')+(t.tapis?'':cdcFld(-1,'kmM','Distance','km',c.kmM,'decimal'))+'</div>';
  h+='<div class="cdc-lh">Ressenti</div><div class="cdc-feel three cd-feels" role="group" aria-label="Ressenti">'+CARDIO_FEELS.map(function(f){
    return '<button type="button" class="cdc-bf f-'+f.v+(feel===f.v?' on':'')+'" aria-pressed="'+(feel===f.v)+'" onclick="cdcFeel(\''+f.v+'\')">'+f.lbl+'</button>'; }).join('')+'</div>';
  h+='</div>';
  h+=cdcFoot(cdcBackSq(editing?'Annuler la correction':'')+'<button type="button" id="cdcSave" class="cdc-cta'+(feel&&r.min>0?'':' wait')+'" onclick="asCardioDone()">'+(editing?'Enregistrer la correction':'Enregistrer')+'</button>');
  return h+'</div>';
}
function cdcMach(id){ asCardioType(id); }
function cdcFeel(v){ var x=asCardioCur(); cdcDirty(x); asCardioFeel(v); }
function cdcDelSeg(i){ var x=asCardioCur(); cdcDirty(x); asCardioDelSeg(i); }
function cdcAddSeg(){
  var x=asCardioCur(); if(!x) return; cdcDirty(x); asCardioAddSeg();
  var el=document.getElementById('cdc-'+(x.cardio.segs.length-1)+'-min'), p=el&&el.closest&&el.closest('.cdc-pal'); if(p&&p.scrollIntoView) p.scrollIntoView({block:'nearest',behavior:'smooth'});
}
