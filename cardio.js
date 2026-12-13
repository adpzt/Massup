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
  if(!t.tapis){ var kmM=cardioNum(c.kmM); r.km=kmM&&kmM>0?kmM:0; }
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
function cardioMusTxt(type){ return cardioType(type).mus.map(function(m){ return CARDIO_MUS_LBL[m]; }).join(' &#xB7; '); }
// Résumé une ligne (calendrier, bilan) : « 🏃 Course tapis · 10 min · 1 km · 104 kcal »
function cardioSummary(c){
  if(!c) return '';
  var t=cardioType(c.type), r=c.res||cardioCalc(c,getProfileBodyWeight());
  var p=[t.ico+' '+t.name+(c.plan?' &#xB7; programme '+c.plan.n+'/'+RUN_PLAN.length:''),cardioFr(r.min,1)+' min'];
  if(r.km) p.push(cardioFr(r.km,2)+' km');
  if(r.dplus) p.push('D+ '+r.dplus+' m');
  if(r.kcal) p.push(r.kcal+' kcal');
  return p.join(' &#xB7; ');
}
// Détail des paliers : « 10 min à 6 km/h · 5 % » / « 15 min niv. 8 »
function cardioSegsTxt(c){
  var t=cardioType(c.type);
  return (c.segs||[]).filter(function(s){ return cardioNum(s.min)>0; }).map(function(s){
    return cardioFr(cardioNum(s.min),1)+' min '+(t.tapis
      ?'&#xE0; '+cardioFr(cardioNum(s.kmh),1)+' km/h &#xB7; '+cardioFr(cardioNum(s.inc),1)+'&#x202F;%'
      :(t.lvl==='R&#xE9;sistance'?'r&#xE9;s. ':'niv. ')+cardioFr(cardioNum(s.lvl),0));
  }).join(' &#x2192; ');
}
// Une course tapis menée au bout = une sortie « Courir » de la semaine (objectif + 🏃 calendrier)
function cardioLogHasRun(l){
  if(!l) return false;
  if(l.sport==='course') return true;
  return !!(l.live&&l.live.exos||[]).some(function(x){
    return x.cardio&&x.cardio.type==='course'&&(x.sets||[]).length>0;
  });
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
      rows.push([l.date,l.time||'','Cardio salle · '+cardioPlain(t.name),r.km||null,r1(r.min),pace?Math.floor(pace/60)+':'+String(pace%60).padStart(2,'0'):'',pace,
        r.kmh?r1(r.kmh):null,r.dplus||null,cardioNum(c.hr),null,null,r.kcal||null,FE[(x.sets[0]||{}).feel]||'','','',txt(cardioPlain(cardioSegsTxt(c)))]);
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
      h+='<div class="cd-seg"><div class="cd-seg-head"><span>Palier '+(i+1)+'</span>'
        +(c.segs.length>1?'<button class="cd-seg-del" onclick="asCardioDelSeg('+i+')" aria-label="Retirer le palier '+(i+1)+'">&#x2715;</button>':'')+'</div>'
        +'<div class="cd-seg-grid'+(t.tapis?'':' two')+'">'
        +asCardioField(i,'min','Dur&#xE9;e','min',s.min,'numeric')
        +(t.tapis
          ?asCardioField(i,'kmh','Vitesse','km/h',s.kmh,'decimal')+asCardioField(i,'inc','Inclinaison','%',s.inc,'decimal')
          :asCardioField(i,'lvl',t.lvl,'',s.lvl,'decimal'))
        +'</div></div>';
    });
    h+='<button class="cd-add" onclick="asCardioAddSeg()">&#xFF0B; Ajouter un palier</button>';
  }
  h+='<div id="cdTotals">'+asCardioTotalsHtml(c)+'</div>';
  h+='<details class="cd-more"'+(c.kcalM||c.hr||c.kmM?' open':'')+'><summary>Ce que la machine affiche <span class="cd-hint">optionnel</span></summary><div class="cd-seg-grid'+(t.tapis?' two':'')+'">'
    +asCardioField(-1,'kcalM','Calories','kcal',c.kcalM,'numeric')
    +asCardioField(-1,'hr','FC moyenne','bpm',c.hr,'numeric')
    +(t.tapis?'':asCardioField(-1,'kmM','Distance','km',c.kmM,'decimal'))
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
  x.cardio.type=id; if(!nt.tapis) x.cardio.kmM=null;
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
  x.cardio.type='course'; x.cardio.plan={n:n}; delete x.cardio.free; _cdEdit={};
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
  x.cardio.segs.splice(i,1);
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
  c.res=cardioCalc(c,getProfileBodyWeight()); // figé : une pesée future ne réécrit pas cette séance
  delete c.feel; delete c.free;
  var mins=Math.max(1,Math.round(c.res.min));
  x.n=1; x.weight=mins;
  if(!editing) AS.pend={reps:mins,feel:feel,setNo:AS.setIdx};
  else { AS.pend.reps=mins; AS.pend.feel=feel; AS.pend.w=mins; }
  asStopRest();
  asValidateSet();
  if(c.type==='course') showToast('&#x1F3C3; Course enregistr&#xE9;e &#x2014; objectif &#xAB;&#x202F;Courir&#x202F;&#xBB; coch&#xE9;');
}

// ── Séance CARDIO SEULE (19/10) : « Un autre sport ? › Course › À la salle » ──
// Un LiveUp d'un seul exo cardio, ouvert directement sur le panneau. Pas de note /20,
// 0 séance de salle (logWeight ignore le cardio) ; une course tapis coche « Courir ».
function asStartCardio(type){
  asLoad();
  if(AS&&AS.step&&AS.step!=='setup'&&AS.step!=='setup2'&&AS.step!=='report'&&AS.exos&&AS.exos.length){
    showToast('Un LiveUp est d&#xE9;j&#xE0; en cours &#x2014; je te le rouvre');
    asShowOverlay(); return;
  }
  var x=asMakeExo('cardio_liss',false);
  AS={createdTs:Date.now(),step:'exo',sel:{sid:null,chosen:{},extras:[],legsMain:null},sound:true,
      startTs:Date.now(),exos:[x],cur:0,setIdx:1,phase:'work',introIdx:0,restEnd:null,restTotal:0,
      end:{energy:null,feeling:null,pain:null,painNote:''},applied:[],repIdx:0,hype:asPick(AS_HYPE),
      sid:null,sname:'Cardio salle',stype:'bonus'};
  cardioEnsure(x);
  if(type&&type!==x.cardio.type){ var t=cardioType(type); x.cardio.type=type; x.cardio.segs=[cardioSegDefault(type)]; if(!t.tapis) x.cardio.kmM=null; }
  try{ initReminders(); DB.reminders.workoutStartedDate=todayStr(); saveDB(); }catch(e){}
  asSave(); asShowOverlay();
}
