"use strict";
/* ═══ 🗓️ SAISONS — source unique (04/11/2026, demande Adrien : « construis la sèche en backup, rien ne change maintenant ») ═══
   Prise de masse jusqu'au dimanche 3 janvier 2027 · SÈCHE du lundi 4 janvier au 1er juin 2027 (décisions 12/10, 19/10, 02/11).
   STABILISATION (17/12/2026, décision d'Adrien) : du 17/12 au 03/01, dernière partie de la masse. Objectifs par PALIERS
   (PALIERS ci-dessous : 2 900 → 2 800 → 2 650 kcal, lipides 75 → 70 → 65), poids à tenir entre 75,5 et 76,5 kg. L'id reste « masse » :
   gravures et règles de séance ne bougent pas, la note suit l'objectif kcal de chaque jour (noteKcal) ; cfg(d).stab dit si la date est en stabilisation.
   Une saison ne change QUE les objectifs et la notation, jamais les données (décision 02/11).

   Ce que la Sèche change (cadre : contexte/adrien.md › Sèche 2027) :
   · nutrition : ~2 250 kcal (29/11, avant 2 450), 160 g de protéines, lipides 60–65 (plancher 55) ;
   · note de semaine : « jours dans le déficit » (2 100-2 500 kcal depuis le 13/12, avant 2 600) au lieu de « ≥ 2 600 », protéines ≥ 150 g ;
     3 séances de muscu visées (+ la course) ;
   · objectifs de la semaine : + abdos (3 séances avec un exo abdo, automatique) ;
   · séance : la note récompense le MAINTIEN (1 rep sous la fourchette à la charge de référence = pleine valeur),
     plus d'alerte « il est temps de monter » ; jambes à chaque séance PUSH / PULL ;
   · bilans : poids −0,35 à −0,55 kg/sem = vert, plateau 2 semaines → cardio salle, photo du mois, tour de taille.

   MODE APERÇU (localStorage massup_seche_preview, par appareil) : la semaine en cours et la suite s'AFFICHENT en Sèche
   (Bilan, objectifs, nutrition, note de la semaine en cours, bilan hebdo). Rien n'est gravé avec le barème Sèche :
   la gravure ne concerne que les semaines closes, qui restent en masse ; les séances LiveUp gardent leurs règles réelles
   (realIdAt : jamais d'aperçu dans ce qui s'enregistre). */
var SAISON=(function(){
  var START='2027-01-04', END='2027-06-01', PK='massup_seche_preview';
  var CFG={
    masse:{id:'masse',lbl:'Prise de masse',banner:'PRISE DE MASSE',start:'2026-03-01',end:'2027-01-03',cible:76,
      // 29/11 (brief coach, Prise2mass/nutrition.md §3) : 400 G · 160 P (plancher 140) ; lipides 75 visés (≤ 75 dès le 01/12), orange au-dessus de 85
      nut:{kcal:{goal:3000,low:2600,kind:'min'},glu:{goal:400,low:300},prot:{goal:160,low:140},lip:{goal:75,max:85}},
      note:{kcalLo:2600,kcalHi:null,protDay:135},seances:null,abdos:0,legsEach:false,rate:null},
    seche:{id:'seche',lbl:'Sèche',banner:'SÈCHE',start:START,end:END,cible:68,gras:12,
      // 29/11 : ~2 250 kcal · 160 P · 60–65 L (plancher 55) · glucides = le reste (~265).
      // 13/12 (Adrien) : départ à 2 300 kcal (275 G) ; séances = l'objectif du Profil (4), plus de « 3 » imposé en Sèche.
      // 13/12 (bilan coach) : maintien estimé ~2 800 → 2 600 ne faisait plus qu'un déficit de ~200 kcal ; plafond 2 500 (note + orange).
      nut:{kcal:{goal:2300,max:2500,kind:'target'},glu:{goal:275,low:200},prot:{goal:160,low:140},lip:{goal:62,max:70}},
      note:{kcalLo:2100,kcalHi:2500,protDay:150},seances:null,abdos:3,legsEach:true,rate:[-0.55,-0.35]}
  };
  // Paliers datés (17/12) : chaque ligne remplace des objectifs à partir de sa date, jusqu'au palier suivant ou à la fin de la saison.
  // Ajouter ici les paliers de la sèche quand le coach aura fait le tableau semaine par semaine (4-10/01).
  // kcal : low-max = la zone tenue (orange en dehors) ; lipides : goal = la MOYENNE de la semaine à ne pas dépasser (avgMax),
  // max = un jour seul au-dessus duquel ça passe en orange. Plat = par portion (cuisine.js).
  var STAB={lbl:'Stabilisation',banner:'STABILISATION',start:'2026-12-17',end:'2027-01-03',poids:[75.5,76.5],plat:{kMin:1000,kMax:1100,lVise:20,lMax:25}};
  // 17/12 (Adrien, après ses pesées) : 2 800 puis 2 700 étaient trop bas, son maintien estimé est à ~2 900 (3 057 kcal/j du 19/11 au 16/12 = +0,15 kg/sem).
  function pal(k,lo,hi,g,l){ return {kcal:{goal:k,low:lo,max:hi,kind:'target'},glu:{goal:g,low:280},prot:{goal:160,low:140},lip:{goal:l,max:l+10,avgMax:l}}; }
  var PALIERS=[
    {from:'2026-12-17',nut:pal(2900,2800,3000,385,75)},
    {from:'2026-12-21',nut:pal(2800,2700,2900,380,70)},
    {from:'2026-12-28',nut:pal(2650,2600,2700,355,65)}
  ];
  function palierAt(d){ var p=null; PALIERS.forEach(function(x){ if(x.from<=d) p=x; }); return p; }
  function today(){ var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function monday(s){ var d=new Date(s+'T12:00:00'), w=d.getDay(); d.setDate(d.getDate()-(w===0?6:w-1));
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function preview(){ try{ return localStorage.getItem(PK)==='1'; }catch(e){ return false; } }
  function setPreview(on){
    try{ if(on) localStorage.setItem(PK,'1'); else localStorage.removeItem(PK); }catch(e){}
    try{ if(typeof INTAKE!=='undefined'&&INTAKE.syncGoals) INTAKE.syncGoals(); }catch(e){}
    try{ if(typeof BILAN!=='undefined') BILAN.render(); }catch(e){}
    try{ if(typeof renderSettingsSeason==='function') renderSettingsSeason(); }catch(e){}
  }
  // Saison RÉELLE d'une date (ce qui s'enregistre : séances, gravures)
  function realIdAt(d){ return (d||today())>=START?'seche':'masse'; }
  // Saison AFFICHÉE : la réelle, ou la Sèche en aperçu à partir de la semaine en cours
  function idAt(d){ d=d||today(); if(d>=START) return 'seche'; if(preview()&&d>=monday(today())) return 'seche'; return 'masse'; }
  function cfg(d){
    d=d||today(); var id=idAt(d), c=CFG[id];
    if(id!=='masse'||d<STAB.start) return c;
    var p=palierAt(d), o={}; Object.keys(c).forEach(function(k){ o[k]=c[k]; });
    o.lbl=STAB.lbl; o.banner=STAB.banner; o.stab=true; o.poids=STAB.poids; o.plat=STAB.plat; o.from=p.from; o.txt=p.txt||''; o.nut=p.nut;
    return o;
  }
  function stab(d){ return !!cfg(d).stab; }
  // Note de semaine (17/12, Adrien : « se fier à l'objectif de chaque jour ») : bornes de kcal qui font compter CE jour.
  // Stabilisation : objectif du jour à 200 kcal près, la même marge que la sèche ; les jours d'avant gardent leur minimum de 2 600.
  function noteKcal(d){ var c=cfg(d); return c.stab?{lo:c.nut.kcal.goal-200,hi:c.nut.kcal.goal+200}:{lo:c.note.kcalLo,hi:c.note.kcalHi}; }
  function kcalOk(d,k){ var z=noteKcal(d); return k!=null&&k>=z.lo&&(z.hi==null||k<=z.hi); }
  function is(id,d){ return idAt(d)===id; }
  // Aperçu en jeu pour cette date (affichage Sèche alors que la vraie saison est la masse)
  function previewAt(d){ return idAt(d)==='seche'&&realIdAt(d)==='masse'; }
  // Objectif de séances de salle d'une semaine : 3 en Sèche (3 muscu + 1 course), sinon celui du profil
  function weekGoal(ws,base){ var c=cfg(ws); return c.seances||base; }
  return {STAB:STAB,PALIERS:PALIERS,stab:stab,noteKcal:noteKcal,kcalOk:kcalOk,START:START,END:END,CFG:CFG,preview:preview,setPreview:setPreview,idAt:idAt,realIdAt:realIdAt,cfg:cfg,is:is,previewAt:previewAt,weekGoal:weekGoal,_monday:monday};
})();
