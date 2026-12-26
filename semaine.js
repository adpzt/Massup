// ═══════════════════════════════════════════════════════════════════════════════════════════
// BILAN DE LA SEMAINE v5 (16/11/2026, demandes Adrien) — pages Nutrition détaillée, Pas & sommeil,
// verdict sans bulles imbriquées et « 3 leviers » chiffrés à la place des conseils génériques du dimanche.
// Retours d'Adrien : « bug nombre de séries (écart tableau / phrase) », « bulles buggées, moches »,
// « la notation ne prend pas en compte mes derniers retours (encore écrit shakers…) »,
// « les trucs en mode conseils du dimanche c'est nul ».
// Module PUR (lecture seule) : il ne fait que calculer et rendre du HTML. Appelé par wrRender (app-7-bilans.js)
// au moment de l'affichage — jamais au chargement. Dépendances : INTAKE, STEPS, SLEEP, DB, rankAddDays,
// volScale/volTier/RADAR_GROUPS (app-2), bilanNoteWeek/noteWeekDetail (app-7).
// ═══════════════════════════════════════════════════════════════════════════════════════════
var WK=(function(){
  var NB='\u202f';
  function nf(n,dec){ if(n==null||isNaN(n)) return '—'; var f=Math.pow(10,dec||0); return (Math.round(n*f)/f).toLocaleString('fr-FR').replace(/\u00a0/g,NB); }
  function day(ws,i){ return rankAddDays(ws,i); }
  function today(){ return todayStr(); }
  var DAYL=['lun','mar','mer','jeu','ven','sam','dim'];
  function dayLbl(d){ var i=(new Date(d+'T12:00:00').getDay()+6)%7; return DAYL[i]; }
  function hm(min){ if(min==null) return '—'; min=((Math.round(min)%1440)+1440)%1440; return Math.floor(min/60)+' h '+String(min%60).padStart(2,'0'); }
  function dur(min){ if(min==null) return '—'; min=Math.round(min); return Math.floor(min/60)+' h'+(min%60?' '+String(min%60).padStart(2,'0'):''); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  // 17/12 : objectifs de la semaine JUGÉE (ceux de son dimanche, en moyenne), pas ceux d'aujourd'hui — le bilan s'ouvre le lundi suivant
  function goalOf(k,ws){ if(typeof INTAKE==='undefined') return null; return INTAKE.goalAt?INTAKE.goalAt(k,ws?rankAddDays(ws,6):null,true):(INTAKE.NUT||[]).filter(function(x){ return x.k===k; })[0]||null; }
  function stabOn(ws){ return typeof SAISON!=='undefined'&&SAISON.stab(rankAddDays(ws,6)); }
  // Poids en stabilisation : la MOYENNE des pesées de la semaine dans la zone (75,5-76,5 kg) = réussi
  function stabPoids(avg){
    var z=SAISON.STAB.poids, r=Math.round(avg*10)/10, t='Moyenne '+nf(r,1)+' kg. ', zt=nf(z[0],1)+' à '+nf(z[1],1)+' kg';
    if(r>z[1]) return {good:false,msg:t+'Au-dessus de la zone ('+zt+') : retire environ 100 kcal, en commençant par les lipides.'};
    if(r<z[0]) return {good:false,msg:t+'Sous la zone ('+zt+') : ajoute environ 100 kcal de riz ou de pâtes.'};
    return {good:true,msg:t+'Stable, dans la zone ('+zt+') : c’est réussi, ne change rien.'};
  }
  // Poids « du moment » en stabilisation : moyenne des 7 derniers jours (la tendance sur 5 pesées remonte trop loin)
  function stabNow(){ var t=today(), m=bwMean(rankAddDays(t,-6),t); if(m!=null) return m; var L=(DB.bodyWeight||[]).filter(function(x){ return parseFloat(x.weight_kg)>0; }); return L.length?parseFloat(L[L.length-1].weight_kg):null; }
  function bwMean(a,b){ var L=(DB.bodyWeight||[]).filter(function(x){ return x.date>=a&&x.date<=b&&parseFloat(x.weight_kg)>0; }); return L.length?L.reduce(function(s,x){ return s+parseFloat(x.weight_kg); },0)/L.length:null; }

  // ── NUTRITION : 7 jours de Yazio (jours COMPLETS seulement, comme les moyennes du Bilan — 09/11) ──
  function nut(ws){
    var keys=['kcal','glu','prot','lip','fib','sucre','sat','sodium','potassium'];
    var days=[], sums={}, cnt={};
    keys.forEach(function(k){ sums[k]=0; cnt[k]=0; });
    for(var i=0;i<7;i++){
      var d=day(ws,i), fut=d>=today(), ok=!fut&&typeof INTAKE!=='undefined'&&INTAKE.complete(d);
      var row={d:d,fut:fut,ok:ok};
      keys.forEach(function(k){ var v=ok?INTAKE.val(d,k):null; row[k]=v; if(v!=null){ sums[k]+=INTAKE.capVal?INTAKE.capVal(d,k,v):v; cnt[k]++; } }); // moyenne : protéines plafonnées (27/11), le jour garde son vrai chiffre
      days.push(row);
    }
    var avg={}; keys.forEach(function(k){ avg[k]=cnt[k]?sums[k]/cnt[k]:null; });
    var noted=days.filter(function(r){ return r.kcal!=null; });
    var low=null, high=null; noted.forEach(function(r){ if(!low||r.kcal<low.kcal) low=r; if(!high||r.kcal>high.kcal) high=r; });
    var SZ=(typeof SAISON!=='undefined')?SAISON.cfg(ws):null;
    var NZ=SZ&&SZ.note?SZ.note:{kcalLo:2600,kcalHi:null,protDay:135};
    var stb=SZ&&stabOn(ws);
    if(stb){ var z7=SAISON.noteKcal(rankAddDays(ws,6)); NZ={kcalLo:z7.lo,kcalHi:z7.hi,protDay:NZ.protDay,goal:(z7.lo+z7.hi)/2}; }
    noted.forEach(function(r){ r.kok=SZ?SAISON.kcalOk(r.d,r.kcal):r.kcal>=NZ.kcalLo&&(NZ.kcalHi==null||r.kcal<=NZ.kcalHi); }); // chaque jour jugé sur SON objectif (17/12)
    var kd=0, pd=0; noted.forEach(function(r){ if(r.kok) kd++; if(r.prot!=null&&r.prot>=NZ.protDay) pd++; });
    var past=days.filter(function(r){ return !r.fut; }).length;
    return {ws:ws,days:days,avg:avg,cnt:cnt,noted:noted.length,past:past,missing:past-noted.length,low:low,high:high,NZ:NZ,kcalDays:kd,protDays:pd,seche:!!(SZ&&SZ.id==='seche')};
  }
  // Diagnostic nutrition : chaque cas a SES solutions (plusieurs, variées) — pas un conseil passe-partout.
  // sev : 3 = gros levier · 2 = à corriger · 1 = détail · 0 = bien
  function nutDiag(N){
    var out=[], A=N.avg, w0=N.ws, gK=goalOf('kcal',w0), gG=goalOf('glu',w0), gP=goalOf('prot',w0), gL=goalOf('lip',w0), stb=stabOn(w0);
    if(!N.noted) return [{sev:3,t:'Rien de Yazio cette semaine',w:'Sans données, impossible de juger tes calories — et la note compte ces jours comme ratés.',o:['Note au moins le dîner et le plus gros repas : une estimation vaut mieux qu’un trou.','Fais ↻ le soir : le raccourci Santé envoie tes totaux Yazio.']}];
    if(N.missing>=2) out.push({sev:2,t:N.missing+' jours sans Yazio',w:'Un jour non noté compte comme raté dans la note ('+(N.NZ.goal?'jours à l’objectif':'jours ≥ '+nf(N.NZ.kcalLo)+' kcal')+').',o:['Même approximatif : « plat livré ≈ 900 kcal » suffit.','Scanne les codes-barres le jour même, pas le lendemain.']});
    if(A.kcal!=null&&gK){
      var gap=gK.goal-A.kcal;
      if(N.seche){
        if(A.kcal>(N.NZ.kcalHi||gK.goal+150)) out.push({sev:3,t:'Au-dessus du déficit : '+nf(A.kcal)+' kcal/jour',w:'Zone visée : '+nf(N.NZ.kcalLo)+'-'+nf(N.NZ.kcalHi)+' kcal.',o:['Les lipides partent en premier : sauce, fromage, huile mesurée à la cuillère.','Garde les glucides autour de la séance, allège le soir.']});
      } else if(stb){
        var zt=nf(gK.low)+'-'+nf(gK.max)+' kcal';
        // Semaine du 14/12 : lundi → mercredi étaient encore à 3 000 kcal, on ne juge que les jours depuis le changement
        if(w0<SAISON.STAB.start){ var D2=N.days.filter(function(r){ return r.kcal!=null&&r.d>=SAISON.STAB.start; }), m2=function(k){ var V=D2.filter(function(r){ return r[k]!=null; }); return V.length?V.reduce(function(s,r){ return s+r[k]; },0)/V.length:null; };
          if(D2.length){ A={kcal:m2('kcal'),glu:m2('glu'),prot:A.prot,lip:m2('lip')}; out.push({sev:0,t:'Jugé depuis jeudi',w:'Avant le 17 décembre, l’objectif était encore de 3 000 kcal.',o:[]}); } }
        if(A.kcal>gK.max) out.push({sev:A.kcal>gK.max+200?3:2,t:'Calories : '+nf(A.kcal)+' kcal/jour',w:'Au-dessus de la zone ('+zt+').',o:['Les lipides partent en premier : huile mesurée à la cuillère, sauce sans crème.','Garde les glucides autour de la séance.']});
        else if(A.kcal<gK.low) out.push({sev:2,t:'Calories : '+nf(A.kcal)+' kcal/jour',w:'Sous la zone ('+zt+') : ce n’est pas encore la sèche.',o:['Ajoute 30 à 40 g de riz ou de pâtes (poids sec) sur un plat = +100 à 140 kcal.','Une banane et une compote avant la séance = +190 kcal.']});
        else out.push({sev:0,t:'Calories dans la zone : '+nf(A.kcal)+' kcal/jour',w:'Zone visée : '+zt+'.',o:[]});
      } else if(gap>150){
        var dips=N.low&&N.high&&(N.high.kcal-N.low.kcal)>900;
        var w='Il manque '+nf(gap)+' kcal par jour en moyenne pour l’objectif ('+nf(gK.goal)+').';
        var o=[];
        if(A.glu!=null&&gG&&A.glu<gG.goal-40) o.push('Glucides ('+nf(A.glu)+' g / '+nf(gG.goal)+') : +150 g de riz ou de pâtes cuits au repas = +200 kcal.','Petit-déj express : 60 g de flocons d’avoine + lait + banane = +450 kcal.','2 tranches de pain complet + miel en collation = +250 kcal.');
        if(A.lip!=null&&gL&&A.lip<gL.goal-10) o.push('1 c. à soupe d’huile d’olive sur le plat = +120 kcal, sans volume en plus.','30 g d’amandes ou de noix de cajou = +180 kcal.');
        if(!o.length) o.push('Un shaker « calories liquides » : 300 ml de lait entier + 1 dose de whey + 40 g d’avoine + 1 banane ≈ 650 kcal, en 2 minutes.','Ajoute une collation fixe à 16 h (fromage blanc + granola ≈ 350 kcal).');
        if(dips) o.unshift('Ton jour le plus bas ('+dayLbl(N.low.d)+' : '+nf(N.low.kcal)+' kcal) fait chuter la moyenne : prévois ce jour-là un plat déjà prêt.');
        out.push({sev:gap>400?3:2,t:'Calories : '+nf(A.kcal)+' kcal/jour',w:w,o:o.slice(0,4)});
      } else if(A.kcal>gK.goal+300){
        out.push({sev:1,t:'Calories au-dessus : '+nf(A.kcal)+' kcal/jour',w:'Objectif '+nf(gK.goal)+'. Pas grave en prise si la balance suit (+0,2 à 0,35 kg/sem).',o:['Regarde la page Poids : si ça monte plus vite que 0,35 kg/sem, retire une collation.']});
      } else out.push({sev:0,t:'Calories dans la cible : '+nf(A.kcal)+' kcal/jour',w:N.kcalDays+'/7 jours au-dessus de '+nf(N.NZ.kcalLo)+' kcal.',o:[]});
    }
    if(A.prot!=null&&gP){
      if(A.prot<gP.goal-10) out.push({sev:A.prot<gP.goal-30?3:2,t:'Protéines : '+nf(A.prot)+' g/jour',w:'Objectif '+nf(gP.goal)+' g : il manque '+nf(gP.goal-A.prot)+' g par jour.',o:['1 dose de whey dans ton shaker de créatine = +24 g.','250 g de skyr ou de fromage blanc = +20 à 25 g.','3 œufs au petit-déj = +19 g.','150 g de poulet ou de thon au lieu de 100 g = +12 g.']});
      else out.push({sev:0,t:'Protéines : '+nf(A.prot)+' g/jour',w:N.protDays+'/7 jours au-dessus de '+N.NZ.protDay+' g.',o:[]});
    }
    if(A.lip!=null&&gL&&A.lip>(gL.max||gL.goal)) out.push({sev:2,t:'Lipides : '+nf(A.lip)+' g/jour (max '+nf(gL.max||gL.goal)+')',w:stb?'L’objectif est une moyenne sur la semaine : un jour de commande passe si les autres compensent.':'Le gras prend la place des glucides qui nourrissent tes séances.',o:stb?['Vise 20 g de lipides par plat, 25 g au maximum.','Une seule commande par semaine, les 6 autres jours autour de '+nf(gL.goal-5)+' g.','Sauce soja, tomate ou skyr plutôt que crème.']:['Livraison : poulet grillé plutôt que pané, sauce tomate plutôt que crème.','Fromage une fois par jour, pas à chaque repas.','Échange 10 g de lipides (90 kcal) contre 25 g de glucides : même calories, meilleures séances.']});
    return out.sort(function(a,b){ return b.sev-a.sev; });
  }

  // ── PAS & SOMMEIL ──
  // Nuits : clé = date du SOIR (SLEEP._night) — même fenêtre que la note v5 (dimanche soir d'avant → samedi soir).
  function act(ws){
    var sw=typeof STEPS!=='undefined'?STEPS.week(ws):null, goal=50000;
    var steps=sw?sw.days.map(function(x){ return {d:x.d,v:x.v,fut:x.fut||x.d>today()}; }):[];
    var low=steps.filter(function(x){ return !x.fut&&x.v!=null&&x.v<1000; });
    var best=null; steps.forEach(function(x){ if(x.v!=null&&!x.fut&&(!best||x.v>best.v)) best=x; });
    var nights=[];
    for(var n=0;n<7;n++){
      var k=typeof wrNightKey==='function'?wrNightKey(ws,n):day(ws,n-1), e=(DB.sleepLog||{})[k], m=null, bed=null;
      if(e&&e.bed&&e.wake&&typeof SLEEP!=='undefined'){ m=SLEEP._duration(e.bed,e.wake); var bm=Number(e.bed.slice(0,2))*60+Number(e.bed.slice(3)); bed=bm<18*60?bm+1440:bm; }
      nights.push({k:k,m:m,bed:bed,wake:e&&e.wake||null});
    }
    var withM=nights.filter(function(x){ return x.m!=null; });
    var avgM=withM.length?withM.reduce(function(s,x){ return s+x.m; },0)/withM.length:null;
    var beds=nights.filter(function(x){ return x.bed!=null; }).map(function(x){ return x.bed; });
    var avgBed=beds.length?beds.reduce(function(s,b){ return s+b; },0)/beds.length:null;
    var spread=beds.length>=3?Math.max.apply(null,beds)-Math.min.apply(null,beds):null;
    var ok7=withM.filter(function(x){ return x.m>=420; }).length;
    return {ws:ws,steps:steps,sum:sw?sw.sum:0,avg:sw?sw.avg:null,n:sw?sw.n:0,goal:goal,low:low,best:best,
      nights:nights,noted:withM.length,avgM:avgM,avgBed:avgBed,spread:spread,ok7:ok7,lateBed:beds.length?Math.max.apply(null,beds):null,earlyBed:beds.length?Math.min.apply(null,beds):null};
  }
  function actDiag(S){
    var out=[];
    if(!S.n) out.push({sev:2,t:'Pas non reçus',w:'Le raccourci Santé n’a rien envoyé cette semaine.',o:['Fais ↻ sur le Bilan : il envoie les pas et Yazio en une fois.']});
    else{
      var miss=Math.max(0,S.goal-S.sum), past=S.steps.filter(function(x){ return !x.fut; }).length||7;
      if(miss>0){
        var perDay=miss/7, min=Math.round(perDay/100);
        var o=['Marche de '+Math.max(10,min)+' min par jour en plus (≈ 100 pas/min) : c’est tout ce qui manque.','Après le dîner : 15 min dehors (≈ 1 800 pas), ça aide aussi à t’endormir plus tôt.','Les appels au téléphone, en marchant.'];
        if(S.low.length) o.unshift(S.low.length+' jour'+(S.low.length>1?'s':'')+' sans sortir ('+S.low.map(function(x){ return dayLbl(x.d); }).join(', ')+') : une seule sortie de 15 min suffit à passer les 1 000 pas.');
        out.push({sev:miss>20000?3:2,t:nf(S.sum)+' pas sur '+nf(S.goal),w:'Il manque '+nf(miss)+' pas, soit ~'+nf(perDay)+' par jour.'+(S.low.length?' Dès le 4 janvier, chaque jour sous 1 000 pas coûtera 0,5 point.':''),o:o.slice(0,4)});
      } else out.push({sev:0,t:nf(S.sum)+' pas : objectif tenu',w:'Meilleur jour : '+(S.best?dayLbl(S.best.d)+' ('+nf(S.best.v)+')':'—')+'.',o:[]});
    }
    if(!S.noted) out.push({sev:1,t:'Aucune nuit notée',w:'La note compte les nuits de 7 h ou plus (1 point).',o:['Note ta nuit le matin (rappel à 9 h 30 dans les réglages).']});
    else{
      var short=S.avgM!=null&&S.avgM<420, late=S.avgBed!=null&&S.avgBed>=25*60, irr=S.spread!=null&&S.spread>=120;
      if(short||late||irr){
        var o2=[];
        if(late){ var aim=Math.max(23*60+30,Math.round((S.avgBed-45)/15)*15); o2.push('Vise '+hm(aim)+' au lit (45 min plus tôt que ta moyenne) : tu t’entraînes le matin, ton corps récupère la nuit.'); }
        if(irr) o2.push('Couchers entre '+hm(S.earlyBed)+' et '+hm(S.lateBed)+' : fixe surtout l’heure de LEVER, même le week-end, le coucher suit.');
        if(short) o2.push('Il manque '+nf(420-S.avgM)+' min par nuit pour 7 h : décale le réveil seulement si tu ne peux pas te coucher plus tôt.');
        o2.push('Écran coupé 30 min avant, et pas de café après 16 h.');
        out.push({sev:(short?2:1)+(late?1:0),t:'Sommeil : '+dur(S.avgM)+' par nuit, coucher '+hm(S.avgBed),w:S.ok7+'/7 nuits de 7 h ou plus'+(S.noted<7?' ('+(7-S.noted)+' non notée'+(7-S.noted>1?'s':'')+')':'')+'.',o:o2.slice(0,4)});
      } else out.push({sev:0,t:'Sommeil : '+dur(S.avgM)+' par nuit',w:S.ok7+'/7 nuits de 7 h ou plus, coucher moyen '+hm(S.avgBed)+'.',o:[]});
    }
    return out.sort(function(a,b){ return b.sev-a.sev; });
  }

  // ── LES 3 LEVIERS : là où la note a perdu le plus de points, avec l'action chiffrée qui les récupère ──
  function levers(B,ws,A){
    if(!B||B.v!==5||B.off) return [];
    var D=noteWeekDetail(B), k20=20/(B.maxRaw||20), N=null, S=null;
    try{ N=nut(ws); }catch(e){} try{ S=act(ws); }catch(e){}
    var L=[];
    D.pil.forEach(function(P){ P.c.forEach(function(c){
      var lost=(c[3]-c[2])*k20; if(lost<0.25) return;
      var lb=c[0], act='';
      if(lb==='Assiduité') act='Bloque tes '+B.goal+' séances dans l’agenda dès lundi (jours fixes). Une séance manquée coûte ~'+nf(2.5*k20,1)+' pt.';
      else if(lb==='Qualité'&&/pas de note/.test(c[1])) act='Fais tes séances en LiveUp : sans note de séance, la qualité compte 0.';
      else if(lb==='Qualité'){ var e=A&&A.topErrs&&A.topErrs[0]; act=e?'Sur '+e.name+' : S1 à OK, S2 à DUR, l’échec seulement à la dernière série.':'Garde 2 reps en réserve en S1 : c’est l’échec trop tôt qui coûte le plus.'; }
      else if(/kcal|déficit/.test(lb)){ var g=goalOf('kcal',ws); act=N&&N.noted?(N.missing?N.missing+' jour'+(N.missing>1?'s':'')+' sans Yazio comptent comme ratés : note-les, même approximatifs. ':'')+(N.low&&N.low.kcal<N.NZ.kcalLo?'Ton jour le plus bas : '+dayLbl(N.low.d)+' ('+nf(N.low.kcal)+' kcal). '+(stabOn(ws)?'Ces jours-là, le shaker et une banane suffisent à remonter.':'Ces jours-là, ajoute un shaker de 650 kcal (lait entier, whey, avoine, banane).'):''):'Note Yazio chaque jour : un jour vide compte comme raté.'; if(!act&&N.NZ.goal&&N.high&&N.high.kcal>N.NZ.kcalHi) act='Ton jour le plus haut : '+dayLbl(N.high.d)+' ('+nf(N.high.kcal)+' kcal). Vise '+nf(N.NZ.goal)+' kcal, à 200 près.'; if(!act) act='Garde au moins '+nf(N.NZ.kcalLo)+' kcal chaque jour.'; }
      else if(/protéines/.test(lb)) act='+1 dose de whey ou 250 g de skyr chaque jour = +20 à 25 g.';
      else if(lb==='Créatine') act=B.crea&&B.crea.mode==='remp'?'Réserve à remplir : 2 × 5 g par jour (matin + soir) jusqu’à 95 %, jamais plus de 10 g.':B.crea?'Réserve pleine à garder : 5 g par jour (ou un shaker), au moins un jour sur deux.':'5 g chaque jour, à heure fixe (au réveil ou avec le café), séance ou pas.';
      else if(lb==='Shaker') act='Vise 5 shakers dans la semaine : kiwi, lait Alpro, collagène et 5 g de créatine dedans.';
      else if(lb==='Pas') act=S?'Il manque '+nf(Math.max(0,S.goal-S.sum))+' pas : ~'+nf(Math.max(0,S.goal-S.sum)/700)+' min de marche par jour.':'Marche 20 min par jour.';
      else if(/Nuits/.test(lb)) act=S&&S.avgBed!=null?'Coucher moyen '+hm(S.avgBed)+' : vise 45 min plus tôt, lever à heure fixe.':'Note tes nuits et vise 7 h.';
      else if(lb==='Plats maison') act='Vise 10 plats maison : cuisine 2 fois en grande quantité dans la semaine.';
      else if(lb==='Compléments') act='Huile, zinc, collagène : au moins 5 jours sur 7 chacun. Pose-les à côté de ta brosse à dents.';
      else if(lb==='Brossage') act='Au moins 1 brossage chaque jour, et 10 dans la semaine (3 jours à 2 brossages suffisent).';
      else if(lb==='Skincare') act='Matin et soir, au moins 5 jours sur 7 chacun.';
      else if(lb==='Course') act='20-25 min faciles une fois dans la semaine.';
      else act='À travailler.';
      L.push({l:lb,pil:P.l,i:P.i,lost:lost,a:act,v:c[1]});
    }); });
    D.malus.forEach(function(m){ L.push({l:m.l,pil:'Malus',i:'⚠️',lost:m.p,a:/pesée/i.test(m.l)?'Pèse-toi au moins une fois (idéal : 3 matins, à jeun).':'Sors au moins 15 min par jour.',v:''}); });
    return L.sort(function(a,b){ return b.lost-a.lost; }).slice(0,3);
  }

  // ── Volume par muscle : phrases alignées sur les MÊMES seuils que les barres (volTier, 01/11) ──
  function volNotes(vol){
    var by={blood:[],low:[],ok:[],gold:[],over:[]};
    RADAR_GROUPS.forEach(function(g){ var v=vol[g.label]||0; by[volTier(g.label,v)].push(g.label+' '+Math.round(v)); });
    var c=volScale('Pecs'), out=[];
    if(by.gold.length) out.push({tone:'gold',t:'Zone gold',l:by.gold,s:c.gold+' à 25 séries : le volume qui fait grandir. À tenir, pas à dépasser.'});
    if(by.ok.length) out.push({tone:'ok',t:'Ça construit',l:by.ok,s:c.blue+' à '+(c.gold-1)+' séries.'});
    if(by.low.length) out.push({tone:'low',t:'Ça entretient',l:by.low,s:c.grey+' à '+(c.blue-1)+' séries : 2 séries de plus par séance et ça passe au bleu.'});
    if(by.blood.length) out.push({tone:'blood',t:'Pas assez',l:by.blood,s:'Sous '+c.grey+' séries (abdos : sous '+volScale('Abdos').grey+') : le muscle ne progresse pas.'});
    if(by.over.length) out.push({tone:'over',t:'Trop',l:by.over,s:'Au-delà de 25 séries, la récupération ne suit plus.'});
    return out;
  }
  function volLegend(){ var c=volScale('Pecs'), a=volScale('Abdos'); return '&lt;'+c.grey+' pas assez · '+c.grey+'-'+(c.blue-1)+' entretient · '+c.blue+'-'+(c.gold-1)+' construit · '+c.gold+'+ gold'+(a.blue!==c.blue?' · abdos : '+a.blue+'+ construit':''); }

  // ── RENDU ──
  function bars(list,opt){
    // list : [{lbl, v, cls, txt}] — opt : {max, line, lineLbl}
    var mx=opt.max||1;
    var h='<div class="wk-bars" role="img" aria-label="'+esc(opt.aria||'')+'">';
    // géométrie fixe (semaine.css) : libellé du bas 16 px + écart 4 px, piste de 96 px
    if(opt.line) h+='<i class="wk-bars__line" aria-hidden="true" style="bottom:'+(20+Math.min(1,opt.line/mx)*96).toFixed(1)+'px"></i>';
    list.forEach(function(x){
      var p=x.v!=null?Math.max(3,Math.min(100,x.v/mx*100)):0;
      h+='<div class="wk-bars__col"><span class="wk-bars__val">'+(x.txt!=null?x.txt:'')+'</span><span class="wk-bars__trk"><i class="'+(x.cls||'')+'" style="height:'+p.toFixed(1)+'%"></i></span><span class="wk-bars__lbl">'+x.lbl+'</span></div>';
    });
    return h+'</div>'+(opt.lineLbl?'<div class="wk-bars__legend">'+opt.lineLbl+'</div>':'');
  }
  function diagHtml(list){
    return list.map(function(x){
      var cls=x.sev>=3?'is-hot':x.sev===2?'is-warn':x.sev===1?'is-info':'is-ok';
      return '<div class="wk-diag '+cls+'"><div class="wk-diag__t">'+esc(x.t)+'</div>'+(x.w?'<div class="wk-diag__w">'+esc(x.w)+'</div>':'')
        +(x.o&&x.o.length?'<ul class="wk-diag__o">'+x.o.map(function(o){ return '<li>'+esc(o)+'</li>'; }).join('')+'</ul>':'')+'</div>';
    }).join('');
  }
  function macroRow(k,v,ws){
    var n=goalOf(k,ws); if(!n) return '';
    var ref=n.kind==='target'?(n.max||n.goal):n.goal, p=v!=null?Math.min(100,v/ref*100):0;
    var state=v==null?'':n.kind==='max'?(v>n.goal?'is-warn':'is-ok'):n.kind==='target'?(v>(n.max||n.goal)?'is-warn':'is-ok'):(v>=n.goal?'is-ok':v>=(n.low||n.goal*0.85)?'':'is-warn');
    var tag=v==null?'non noté':n.kind==='max'?(v>n.goal?'au-dessus':'✓ sous le max'):n.kind==='target'?(v>(n.max||n.goal)?'au-dessus':'✓ cible'):(v>=n.goal?'✓ objectif':Math.round(v/n.goal*100)+NB+'%');
    return '<div class="wk-mac"><div class="wk-mac__top"><span class="wk-mac__n">'+n.lbl+'</span><span class="wk-mac__v">'+(v!=null?nf(v):'—')+'<small> / '+nf(n.goal)+' '+n.u+(n.kind==='max'?' max':'')+'</small></span></div>'
      +'<div class="bl-trk"><i class="'+state+'" style="width:'+p.toFixed(0)+'%;'+(state?'':'background:var(--in-'+n.col+')')+'"></i></div><div class="wk-mac__tag '+state+'">'+tag+'</div></div>';
  }
  function stepper(field,label,sub,max){
    var v=WR[field]==null?0:WR[field];
    return '<div class="wk-step"><div class="wk-step__txt"><div class="wk-step__l">'+label+'</div><div class="wk-step__s">'+sub+'</div></div>'
      +'<button type="button" class="wk-step__b" aria-label="Moins" onclick="wrSetCount(\''+field+'\','+Math.max(0,v-1)+')"'+(v<=0?' disabled':'')+'>−</button>'
      +'<span class="wk-step__v" aria-live="polite">'+v+'</span>'
      +'<button type="button" class="wk-step__b" aria-label="Plus" onclick="wrSetCount(\''+field+'\','+Math.min(max,v+1)+')"'+(v>=max?' disabled':'')+'>+</button></div>';
  }
  function creaWeekEditor(ws){
    var cw=ws>=CREA.NOTE_FROM?creaWeek(ws):null, t=todayStr(), h='';
    h+='<div class="wk-p">💊 Créatine'+(cw?' · jauge '+nf(cw.noteSun)+' % '+(cw.done?'dimanche soir':'à ce jour')+' (≥ 95 % = 2 · 90-94 % = 1) · '+nf(cw.pts,2).replace('.',',')+'/2':' · '+creaPrisesWeek(ws)+'/7 prises de 5 g (compte 1 pt)')+'</div>';
    // 29/11 (Adrien) : en PRISES de 5 g (− / +), comme le compteur du Bilan
    for(var i=0;i<7;i++){ var d=rankAddDays(ws,i); if(d>t) break; var p=creaPrises(d);
      h+='<div class="bl-crea-day"><div style="min-width:0"><div class="bl-crea-day__d">'+dayLbl(d)+' · '+(p?p+NB+'prise'+(p>1?'s':''):'rien')+'</div></div><div class="bl-crea-seg" role="group" aria-label="Prises de créatine '+dayLbl(d)+'">'
        +'<button type="button" onclick="creaRemovePrise(\''+d+'\');wrRender()" aria-label="Retirer une prise"'+(p<=0?' disabled':'')+'>−</button>'
        +'<span class="bl-crea-seg__v" aria-hidden="true">'+p+'</span>'
        +'<button type="button" onclick="creaAddPrise(\''+d+'\');wrRender()" aria-label="Ajouter une prise"'+(p>=CREA_PRISES_MAX_DAY?' disabled':'')+'>+</button></div></div>'; }
    return h;
  }
  // Poids de la semaine : le verdict (dans la zone ou non) et la phrase — partagés par la page Nutrition et sa version Courant
  function bwInfo(ws,A){
    if(stabOn(ws)){ var sp=stabPoids(bwMean(ws,rankAddDays(ws,6))||parseFloat(A.bwEnd.weight_kg)); return {r:A.bwDelta,good:sp.good,msg:sp.msg}; }
    var r=A.bwDelta, sz=typeof SAISON!=='undefined'&&SAISON.is('seche',ws);
    var good=sz?(r<=-0.35&&r>=-0.55):(r>=0.15&&r<=0.4);
    var msg=sz?(r>-0.15?'Ça ne baisse pas : si ça dure 2 semaines, + 20-30 min de cardio salle.':r>-0.35?'Ça baisse, un peu lentement (zone −0,35 à −0,55 kg/sem).':r>=-0.55?'Pile dans la zone de sèche.':'Trop rapide : remonte ~150 kcal, on veut perdre du gras, pas du muscle.')
      :(r>0.4?'Au-dessus de la zone (0,2-0,35 kg/sem) : si ça se répète 2 semaines, retire ~150 kcal.':r>=0.15?'Dans la zone de prise propre (0,2-0,35 kg/sem). Continue.':r>=-0.2?'Stable : en prise, c’est le signal de manger un peu plus.':'En baisse en pleine prise : il manque des calories.');
    return {r:r,good:good,msg:msg};
  }
  function nutHtml(ws,A){
    var N=nut(ws), gK=goalOf('kcal',ws), h='';
    h+='<div class="wr-say">Ton carburant, jour par jour.</div>';
    h+='<div class="wk-hero"><span class="wk-hero__v">'+(N.avg.kcal!=null?nf(N.avg.kcal):'—')+'</span><span class="wk-hero__u">kcal / jour</span></div>';
    h+='<div class="wk-sub">'+(N.noted?'moyenne sur '+N.noted+' jour'+(N.noted>1?'s':'')+' complet'+(N.noted>1?'s':'')+' · objectif '+nf(gK?gK.goal:2700):'aucun jour reçu de Yazio')+'</div>';
    var mx=Math.max(gK?gK.goal*1.15:3400,N.high?N.high.kcal*1.05:0);
    h+=bars(N.days.map(function(r){ var ok=!!r.kok;
      return {lbl:dayLbl(r.d),v:r.kcal,cls:r.kcal==null?'':ok?'is-ok':'is-warn',txt:r.kcal!=null?nf(r.kcal/1000,1)+'k':(r.fut?'':'—')}; }),
      {max:mx,line:N.NZ.goal||N.NZ.kcalLo,lineLbl:N.NZ.goal?'— trait : objectif '+nf(N.NZ.goal)+' kcal · '+N.kcalDays+'/7 jours à l’objectif, à 200 kcal près':'— trait : '+nf(N.NZ.kcalLo)+' kcal, le seuil qui compte dans la note ('+N.kcalDays+'/7 jours)',aria:'Calories par jour'});
    h+='<div class="wk-sec">Macros · moyenne</div>';
    h+=macroRow('glu',N.avg.glu,ws)+macroRow('prot',N.avg.prot,ws)+macroRow('lip',N.avg.lip,ws);
    // 23/11 (Adrien) : « Le reste » (fibres, sucres, saturées, sodium) retiré — Yazio ne les connaît pas pour beaucoup d'aliments
    h+='<div class="wk-sec">Ce qu’il faut en retenir</div>'+diagHtml(nutDiag(N));
    h+='<div class="wk-sec">À confirmer</div>';
    // 27/11 (Adrien : « corriger la barre et/ou la note si au bilan j'ajoute quelque chose ») : dès la semaine du 23/11, la
    // créatine se corrige ICI jour par jour (0 / 5 / 10 g) → la réserve et la note se recalculent tout de suite ; la note ne
    // se fige qu'après la validation de ce bilan. Shaker : compteur seulement s'il est activé (lait Alpro + collagène).
    if(ws>=CREA.LEGACY_TO) h+=creaWeekEditor(ws);
    else h+=stepper('shaker','🥤 Créatine','jours pris · compte 1 pt dans la note',7);
    if(ws>=CREA.NOTE_FROM&&shakerOnWeek(ws)) h+=stepper('shaker','🥤 Shaker','sur 7 · objectif 5 · compte 1 pt dans la note',7);
    h+=stepper('maison','🍲 Plats maison','sur 14 repas · ne compte plus dans la note, juste le suivi',14);
    // Poids : la conséquence directe des calories
    if(A&&A.bwDelta!=null&&A.bwEnd){
      var W=bwInfo(ws,A), r=W.r, good=W.good, msg=W.msg;
      h+='<div class="wk-sec">Ton poids</div><div class="wk-bw"><span class="wk-bw__v">'+nf(A.bwEnd.weight_kg,1)+'<small> kg</small></span><span class="wk-bw__d '+(good?'is-ok':'is-warn')+'">'+(r>0?'+':'')+nf(r,1)+' kg</span></div><div class="wk-p">'+msg+'</div>';
    }
    return h;
  }
  function actHtml(ws){
    var S=act(ws), h='';
    h+='<div class="wr-say">Ce qui se passe hors de la salle.</div>';
    h+='<div class="wk-sec wk-sec--first">👟 Pas</div>';
    h+='<div class="wk-hero"><span class="wk-hero__v">'+nf(S.sum)+'</span><span class="wk-hero__u">/ '+nf(S.goal)+' pas</span></div>';
    h+='<div class="bl-trk bl-trk--lg wk-trk"><i class="'+(S.sum>=S.goal?'is-done':'')+'" style="width:'+Math.min(100,S.sum/S.goal*100).toFixed(0)+'%"></i></div>';
    var mx=Math.max(10000,S.best?S.best.v*1.05:0);
    h+=bars(S.steps.map(function(x){ return {lbl:dayLbl(x.d),v:x.v,cls:x.v==null?'':x.v<1000?'is-hot':x.v<5000?'is-warn':x.v>=7000?'is-ok':'',txt:x.v!=null?nf(x.v/1000,1)+'k':(x.fut?'':'—')}; }),
      {max:mx,line:S.goal/7,lineLbl:'— trait : '+nf(S.goal/7)+' pas/jour pour l’objectif',aria:'Pas par jour'});
    h+='<div class="wk-sec">😴 Sommeil</div>';
    h+='<div class="wk-duo"><div><span class="wk-duo__v">'+dur(S.avgM)+'</span><span class="wk-duo__l">par nuit</span></div><div><span class="wk-duo__v">'+hm(S.avgBed)+'</span><span class="wk-duo__l">coucher moyen</span></div><div><span class="wk-duo__v">'+S.ok7+'<small>/7</small></span><span class="wk-duo__l">nuits ≥ 7 h</span></div></div>';
    // Dès la semaine du 23/11 : nuits du lundi soir au dimanche soir, étiquetées par le soir du coucher
    var eve=typeof WR_MORNING_FROM!=='undefined'&&ws>=WR_MORNING_FROM;
    h+=bars(S.nights.map(function(x){ return {lbl:dayLbl(eve?x.k:rankAddDays(x.k,1)),v:x.m,cls:x.m==null?'':x.m>=420?'is-ok':x.m>=360?'is-warn':'is-hot',txt:x.m!=null?(Math.round(x.m/6)/10).toString().replace('.',',')+'h':'—'}; }),
      {max:600,line:420,lineLbl:'— trait : 7 h ('+(eve?'nuit du jour indiqué → réveil le lendemain':'nuit du jour d’avant → réveil le jour indiqué')+')',aria:'Durée de sommeil par nuit'});
    h+='<div class="wk-sec">Ce qu’il faut en retenir</div>'+diagHtml(actDiag(S));
    var runOn=typeof RUN_NOTE_START!=='undefined'&&ws>=RUN_NOTE_START; // 13/12 : course comptée dès le 07/12
    h+='<div class="wk-sec">À confirmer</div>'+stepper('run','🏃 Course','sorties'+(runOn?' · 1 obligatoire, compte 1 pt':' · hors note cette semaine-là'),3);
    return h;
  }
  function verdictHtml(B,ws,A,theme){
    var D=noteWeekDetail(B), h='', f=function(x){ return nf(x,1); };
    h+='<div class="wr-say">Le verdict de ta semaine.</div>';
    h+='<div class="wr-hero-wrap">'+(theme?'<div class="wr-halo"></div>':'')
      +(B.note>=18?'<div class="wr-confetti"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>':'')
      +'<div class="wr-note20 '+note20Cls(B.note)+'"><span class="wr-note20-v" data-cu="'+B.note+'"'+(B.note%1?' data-cu-dec="1"':'')+'>0</span><span class="wr-note20-sur">/20</span></div></div>';
    if(B.note>=18) h+='<div class="wr-badge gold">👑 Semaine en or</div>';
    else if(B.note>=14) h+='<div class="wr-badge blue">💪 Le standard MASSUP</div>';
    h+='<div class="wk-detail">'+D.pil.map(function(P){
      if(P.off) return '<div class="wk-pil"><div class="wk-pil__top"><span class="wk-pil__l">'+P.i+' '+P.l+'</span><span class="wk-pil__p"><small>hors note</small></span></div></div>';
      return '<div class="wk-pil"><div class="wk-pil__top"><span class="wk-pil__l">'+P.i+' '+P.l+'</span><span class="wk-pil__p">'+f(P.p)+'<small> / '+P.m+'</small></span></div>'
        +'<div class="bl-trk"><i class="'+(P.p>=P.m*0.85?'is-done':P.p<P.m*0.5?'is-warn':'')+'" style="width:'+Math.min(100,P.p/P.m*100).toFixed(0)+'%"></i></div>'
        +'<div class="wk-pil__c">'+P.c.map(function(c){ return '<span>'+esc(c[0])+' <b>'+esc(c[1])+'</b> <em>'+f(c[2])+'/'+c[3]+'</em></span>'; }).join('')+'</div></div>';
    }).join('')
      +D.malus.map(function(m){ return '<div class="wk-malus"><span>⚠️ '+esc(m.l)+'</span><b>−'+f(m.p)+'</b></div>'; }).join('')
      +(B.scaled?'<div class="wk-foot">Total sur '+B.maxRaw+', ramené sur 20.</div>':'')+'</div>';
    var L=levers(B,ws,A);
    if(L.length){
      h+='<div class="wk-sec">Tes 3 leviers pour la semaine prochaine</div><ol class="wk-lev">'+L.map(function(x){
        return '<li><div class="wk-lev__top"><span>'+x.i+' '+esc(x.l)+(x.v?' · '+esc(x.v):'')+'</span><b>+'+f(x.lost)+' pt</b></div><div class="wk-lev__a">'+esc(x.a)+'</div></li>';
      }).join('')+'</ol>';
    } else h+='<div class="wk-p wk-p--good">Rien à grappiller : même plan la semaine prochaine.</div>';
    return h;
  }
  return {nut:nut,nutDiag:nutDiag,act:act,actDiag:actDiag,levers:levers,volNotes:volNotes,volLegend:volLegend,nutHtml:nutHtml,actHtml:actHtml,verdictHtml:verdictHtml,bwInfo:bwInfo,stabPoids:stabPoids,stabNow:stabNow,bwMean:bwMean,stabOn:stabOn,goalOf:goalOf,_hm:hm,_dur:dur,_nf:nf,_esc:esc};
})();

// ═══════════════════════════════════════════════════════════════════════════════════════════
// DA « COURANT » · BILAN DE LA SEMAINE ET DU MOIS (16/12/2026) — WRC, préfixe wrc- (courant-semaine.css)
// Adrien : « quand je mets revoir le bilan de la semaine, c'est catastrophique […] tout est ancienne DA […] à revoir ».
// AFFICHAGE SEULEMENT : mêmes données (wrAnalyze, mrAnalyze, WK, bilanNoteWeek) et mêmes actions (wrGoto, wrSubmit,
// wrSetCount, creaAddPrise…) que la version actuelle. Appelé par wrRender / mrRender (app-7).
// Une étape = une couleur, un titre, un chiffre fort, puis des cartes. Briques reprises de DACD (steps.js).
// ═══════════════════════════════════════════════════════════════════════════════════════════
var WRC=(function(){
  'use strict';
  var NB=' ';
  var DOW=['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'], DL=['lun','mar','mer','jeu','ven','sam','dim'];
  var MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  var MS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
  // couleur d'étape : [couleur, début et fin du dégradé des chiffres]
  var TH={mint:['#71FFB4','#71FFB4','#3FD9FF'],blue:['#4D9DFF','#8EC1FF','#4D9DFF'],gold:['#FFC94D','#FFE08A','#E8B23A'],cyan:['#3FD9FF','#9BEBFF','#3FD9FF'],
    ora:['#FF9F5A','#FFB86B','#FF7A3D'],grn:['#3FD68A','#5BF0A6','#2FB774'],vio:['#9B8CFF','#B4A8FF','#7C6CF0']};
  var SE={push:['PUSH','#FF8452'],pull:['PULL','#4D9DFF'],pull2:['PULL','#4D9DFF'],legs:['LEGS','#C97BFF'],maison:['Maison','#9B8CFF']};
  var PIL={'Salle':['dumb','#4D9DFF'],'Nutrition':['food','#FF9F5A'],'Activité':['steps','#3FD68A'],'Soin':['face','#C792EA'],'Récup & course':['moon','#3FD68A'],'Pas':['steps','#3FD68A'],'Malus':['alert','#FF7B72']};
  var TIER={gold:'#E8B23A',ok:'#4D9DFF',low:'#E8EAF0',blood:'#FF7B72',over:'#FF9F5A'};
  // icônes absentes de courant.js (les autres viennent de son sprite #dai-…)
  var OWN={home:'<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5M10 20v-5h4v5"/>',arms:'<circle cx="12" cy="4.6" r="1.8"/><path d="M4 9.5h16M12 9.5v5M12 14.5l-4 6M12 14.5l4 6"/>',
    alert:'<path d="M12 3 2 20h20Z"/><path d="M12 10v4M12 17v.5"/>',back:'<path d="m15 18-6-6 6-6"/>',down:'<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>'};
  var seq=0;

  function on(){ return typeof DACD!=='undefined'&&DACD.on()&&!FEATURE_RANK; }
  function ic(k){ return '<svg class="dcd-i" viewBox="0 0 24 24" aria-hidden="true">'+(OWN[k]||'<use href="#dai-'+k+'"/>')+'</svg>'; }
  function chip(k,c){ return '<span class="dcd-chip"'+(c?' style="--c:'+c+'"':'')+'>'+ic(k)+'</span>'; }
  function fr(n,d){ return Number(n).toLocaleString('fr-FR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0}).replace(/ /g,NB); }
  function nf(n,d){ return WK._nf(n,d); }
  function s(n){ return n>1?'s':''; }
  function dayN(d){ return Number(d.slice(8,10)); }
  function dowOf(d){ return (new Date(d+'T12:00:00').getDay()+6)%7; }
  function long(d){ return DOW[dowOf(d)]+' '+dayN(d)+' '+MO[Number(d.slice(5,7))-1]; }
  function short(d){ return dayN(d)+' '+MS[Number(d.slice(5,7))-1]; }
  function range(ws){ var su=rankAddDays(ws,6); return 'Semaine du '+(ws.slice(0,7)===su.slice(0,7)?dayN(ws):short(ws))+' au '+short(su); }
  // les phrases communes avec la version actuelle commencent par un emoji : ici l'icône de la carte suffit
  function clean(t){ return String(t).replace(/^(?:&#x(?:1F[0-9A-F]{3}|2[3-7B][0-9A-F]{2}|FE0F);|[⌀-➿️]|[\uD83C-\uD83E][\uDC00-\uDFFF]|\s)+/i,'').replace(/^./,function(c){ return c.toUpperCase(); }); }
  function noteCol(n){ return 'var(--bl-note-'+(n<8?1:n<12?2:n<14?3:n<18?4:5)+')'; }
  function num(txt,n,f){ return '<span data-dcd-n="'+n+'" data-dcd-f="'+(f||'int')+'">'+txt+'</span>'; }

  // ── Briques ──
  function title(t,sub){ return '<h2 class="wrc-t">'+t+'</h2>'+(sub?'<p class="wrc-s">'+sub+'</p>':''); }
  function tag(t,c){ return '<span class="wrc-tag" style="--c:'+c+'">'+t+'</span>'; }
  function card(inner,cls,st){ return '<section class="dcd-card'+(cls?' '+cls:'')+'"'+(st?' style="'+st+'"':'')+'>'+inner+'</section>'; }
  function head(k,c,t,right){ return '<div class="wrc-h">'+chip(k,c)+'<h3>'+t+'</h3>'+(right||'')+'</div>'; }
  function track(p,c){ return '<div class="dcd-trk" style="--c:'+c+'"><i style="width:'+Math.max(0,Math.min(100,p)).toFixed(1)+'%"></i></div>'; }
  function say(k,c,t,sub,right){ return '<div class="wrc-say">'+chip(k,c)+'<div class="wrc-say__t"><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>'+(right||'')+'</div>'; }
  // La note : même carte que l'écran « Note de la semaine » (bilan.js, noteDcd)
  function noteCard(lab,n,right){
    var c=noteCol(n), g=n>=18;
    return '<section class="dcd-note" style="--nc:'+c+'"><div class="dcd-note__h"><span class="dcd-lab">'+lab+'</span>'+(right||'')+'</div>'
      +'<div class="dcd-note__v"><span class="'+(g?'bl-gold-txt':'')+'"'+(g?'':' style="color:'+c+'"')+' data-dcd-n="'+n+'" data-dcd-f="d1">'+fr(n,1)+'</span><small>/20</small></div>'
      +'<div class="dcd-scale" aria-hidden="true"><i style="flex:8;background:var(--bl-note-1)"></i><i style="flex:4;background:var(--bl-note-2)"></i><i style="flex:2;background:var(--bl-note-3)"></i><i style="flex:4;background:var(--bl-note-4)"></i><i style="flex:2;background:var(--bl-note-5)"></i>'
      +'<span class="dcd-mk" style="left:calc('+Math.min(100,n/20*100).toFixed(1)+'% - 1.5px)"></span></div>'
      +'<div class="dcd-ticks" aria-hidden="true"><span style="left:0;transform:none">0</span><span style="left:40%">8</span><span style="left:60%">12</span><span style="left:70%">14</span><span style="left:90%">18</span><span style="left:auto;right:0;transform:none">20</span></div></section>';
  }
  // « 57.5 kg » → « 57,5 kg », insécable
  function kg(t){ return String(t).replace(/(\d)\.(\d)/g,'$1,$2').replace(/ (?=kg)/g,NB); }
  function pilOf(l){ return PIL[String(l).split(' · ')[0]]||['target','#A3AAB8']; }
  function noteTag(n){ return n>=18?tag('En or','#E8B23A'):n>=14?tag('Le standard MASSUP','#4D9DFF'):''; }
  // Grand chiffre teinté de la couleur de l'étape
  function hero(lab,v,sur,right,under,cls){ return '<section class="dcd-note wrc-hero'+(cls?' '+cls:'')+'" style="--nc:var(--th)"><div class="dcd-note__h"><span class="dcd-lab">'+lab+'</span>'+(right||'')+'</div>'
    +'<div class="dcd-note__v"><span class="dcd-g">'+v+'</span>'+(sur?'<small>'+sur+'</small>':'')+'</div>'+(under||'')+'</section>'; }
  // 7 barres + valeur et jour dessous. L = [{d, v, h, bad, na, txt}]
  function week7(L,goal,goalLab){
    return '<div class="dcd-chart" style="--gut:'+(goalLab.length>3?36:24)+'px">'+DACD.bars(L.map(function(x){ return {h:x.h,bad:x.bad,na:x.na}; }),{goal:goal,goalLab:goalLab})
      +'<div class="wrc-ax">'+L.map(function(x){ return '<span><b>'+x.txt+'</b>'+x.l+'</span>'; }).join('')+'</div></div>';
  }
  function stepper(field,k,c,label,sub,max){
    var v=WR[field]==null?0:WR[field];
    return '<div class="wrc-step">'+chip(k,c)+'<div class="wrc-say__t"><b>'+label+'</b><small>'+sub+'</small></div>'+pm(v,'wrSetCount(\''+field+'\','+Math.max(0,v-1)+')','wrSetCount(\''+field+'\','+Math.min(max,v+1)+')',v<=0,v>=max,label)+'</div>';
  }
  function pm(v,minus,plus,noMinus,noPlus,lbl){
    return '<div class="wrc-pm" role="group" aria-label="'+lbl+'"><button type="button" aria-label="Moins" onclick="'+minus+'"'+(noMinus?' disabled':'')+'>−</button><b aria-live="polite">'+v+'</b><button type="button" aria-label="Plus" onclick="'+plus+'"'+(noPlus?' disabled':'')+'>+</button></div>';
  }
  function weight(A,r,good,msg,per){
    return card('<div class="wrc-h">'+chip('scale','#3FD9FF')+'<h3>Ton poids</h3><span class="dcd-delta '+(good?'up':'wrc-warn')+'">'+(r>0?'+':r<0?'−':'')+fr(Math.abs(r),1)+' kg <small>'+per+'</small></span></div>'
      +'<div class="wrc-v30">'+num(fr(A.bwEnd.weight_kg,1),A.bwEnd.weight_kg,'d1')+'<small>kg</small></div><p class="wrc-p">'+clean(msg)+'</p>');
  }
  // Constats : seulement ce qui cloche (ce qui va se lit déjà dans les chiffres au-dessus), avec le gain de chaque solution à droite
  function gain(o){ var m=String(o).match(/^(.*?)\s*=\s*(\+[\d\s à]+(?:kcal|g))\b[,.]?\s*(.*)$/);
    if(!m) return '<li><span>'+WK._esc(o)+'</span></li>';
    return '<li><span>'+WK._esc(m[1])+(m[3]?' <small>('+WK._esc(m[3].replace(/\.$/,''))+')</small>':'')+'</span><b>'+WK._esc(m[2].trim().replace(/\s+(kcal|g)$/,NB+'$1'))+'</b></li>'; }
  function diags(list){
    return list.filter(function(x){ return x.sev; }).map(function(x){ var c=x.sev>=3?'#FF7B72':x.sev===2?'#FFC94D':'#3FD9FF';
      return card(say('alert',c,WK._esc(x.t),WK._esc(x.w))+(x.o&&x.o.length?'<ul class="wrc-ul">'+x.o.map(gain).join('')+'</ul>':'')); }).join('');
  }
  // Écran complet : en-tête, avancée, contenu, boutons
  function shell(body,o){
    var t=TH[o.th]||TH.mint, p='';
    for(var i=0;i<o.n;i++) p+='<button type="button" class="'+(i<=o.i?'on':'')+(i===o.i?' cur':'')+'" aria-label="Étape '+(i+1)+' sur '+o.n+(i===o.i?' (en cours)':'')+'" onclick="'+o.go+'('+i+')"></button>';
    var h='<div class="wrc" style="--th:'+t[0]+';--g1:'+t[1]+';--g2:'+t[2]+'">'+DACD.top(o.title,{close:o.close,x:true})+'<div class="wrc-prog">'+p+'</div>'
      +'<div class="as-scroll wrc-scroll">'+o.html+'</div>'
      +'<div class="wrc-foot">'+(o.back?'<button type="button" class="wrc-sq" aria-label="Étape précédente" onclick="'+o.back+'">'+ic('back')+'</button>':o.later?'<button type="button" class="wrc-sq wrc-later" onclick="'+o.close+'">'+o.later+'</button>':'')
      +'<button type="button" class="wrc-cta'+(o.white?' wh':'')+'"'+(o.off?' disabled':'')+' onclick="'+o.next+'">'+o.cta+(o.sub?'<small>'+o.sub+'</small>':'')+'</button></div></div>';
    var fresh=STEPS.renderScreen(body,h,o.key,o.dir);
    if(fresh) DACD.enter(body); else body.classList.remove('dcd-in'); // un bouton touché : rien ne rejoue
  }

  // ══════════ SEMAINE ══════════
  function week(body){
    var A=WR.A, i=WR.idx, ws=WR.week, dir=_wrDir; _wrDir='fwd';
    if(!WR._k) WR._k=++seq; // chaque ouverture rejoue l'arrivée
    var P=[sOpen,sSeances,sExec,sMuscles,WR.v5?sNut:sAsk,sAct,sVerdict][i](A,ws);
    var capOn=typeof CAP!=='undefined'&&CAP.after(ws), next=['wrGoto(1)','wrGoto(2)','wrGoto(3)','wrGoto(4)','wrGoto(5)','wrSubmit()',capOn?'wrToCap()':'wrClose()'][i];
    shell(body,{title:range(ws),n:7,i:i,go:'wrGoto',close:'wrClose()',th:P.th,html:P.h,key:'wrc|'+WR._k+'|'+i,dir:dir,
      back:i?'wrGoto('+(i-1)+')':'',later:!i&&!WR.replay?'Plus tard':'',next:next,white:i===6,
      off:(i===5||(i===4&&!WR.v5))&&wrMissing(),
      cta:['C’est parti','Suivant','Suivant','Suivant','Suivant','Voir le verdict',capOn?'La suite':'Terminer'][i],sub:['','ton exécution','tes muscles','nutrition et poids','pas et sommeil','',capOn?'ton cap de la semaine':''][i]});
  }
  // 1 · L'ouverture : le compte de séances, posé sur les 7 jours
  function sOpen(A,ws){
    var gold=A.v>=5, ok=!gold&&A.v>=A.goal, off=A.frozen>=5&&A.goal===0;
    var sub=off?'Semaine gelée : la salle est hors note.':gold?'Cinq séances, plus que prévu. Savoure, et surveille la récup.':ok?'C’est exactement ce rythme qui construit.':A.v>=A.goal-1?'Il s’en est fallu d’une séance.':A.v>=2?'Semaine légère. On regarde ce qui s’est passé.':A.v>0?'Une seule séance. On en parle.':'Semaine blanche. On en parle, sans se mentir.';
    var by={}; A.det.forEach(function(d){ (by[d.date]=by[d.date]||[]).push(d); });
    var days='<div class="wrc-days">'+DL.map(function(l,k){ var d=rankAddDays(ws,k), L=by[d], fz=rankInPause(d), t=L&&(SE[L[0].type]||SE.maison);
      return '<span class="'+(L?'on':fz?'fz':'')+'"'+(t?' style="--c:'+t[1]+'"':'')+'><i>'+(L?ic(L[0].type==='maison'?'home':'dumb'):fz?ic('snow'):'')+'</i>'+l+'</span>'; }).join('')+'</div>';
    var r=off?tag('Semaine gelée','#7FD3FF'):gold?tag('Semaine légendaire','#E8B23A'):ok?tag('Objectif rempli','#71FFB4'):A.frozen?tag(A.frozen+' jour'+s(A.frozen)+' gelé'+s(A.frozen),'#7FD3FF'):'';
    var h=title(WR.replay?'Retour sur ta semaine':'Salut Adrien',sub)+hero('Séances',num(fmtSeances(A.v),A.v,A.v%1?'d1':'int'),'/'+A.goal,r,days);
    var st=[];
    if(A.prs.length) st.push(['Records',A.prs.length,'']);
    if(A.avgNote!==null) st.push(['Moyenne',fmtSeances(A.avgNote),'/20']);
    if(A.stretchCt) st.push(['Étirements',A.stretchCt,'jour'+s(A.stretchCt)]);
    if(st.length) h+=DACD.stats(st);
    try{ var cs=wrConsigne(ws,A); if(cs) h+=card('<div class="wrc-h">'+chip('target','#71FFB4')+'<h3>Ta consigne pour la semaine</h3></div><p class="wrc-big">'+cs+'</p>'); }catch(e){ console.warn('[MASSUP] consigne :',e); }
    return {th:gold?'gold':'mint',h:h};
  }
  // 2 · Les séances
  function sSeances(A){
    if(!A.det.length) return {th:'blue',h:title('Tes séances','Aucune séance de salle cette semaine.')+card(say('cal','#4D9DFF','Programme une séance','La reprise commence par là, pas par de la motivation.'))};
    var best=null, h='', d=A.prevV!=null&&A.prevV>0&&Math.abs(A.v-A.prevV)>=1?A.v-A.prevV:0;
    A.det.forEach(function(x){ if(x.note!==null&&(!best||x.note>best.note)) best=x; });
    h+=title('Tes séances',d>0?'La trajectoire est bonne.':d<0?'Plus légère que la précédente, ça arrive. Deux d’affilée, c’est une tendance.':A.det.length+' séance'+s(A.det.length)+' de salle cette semaine.');
    if(best){ var bt=SE[best.type]||SE.maison, c=noteCol(best.note);
      h+='<section class="dcd-note wrc-best" style="--nc:'+c+'"><div><span class="dcd-lab">Meilleure séance</span><b>'+long(best.date)+'</b><small style="color:'+bt[1]+'">'+bt[0]+'</small></div><div class="wrc-best__v" style="color:'+c+'">'+num(fmtSeances(best.note),best.note)+'<small>/20</small></div></section>'; }
    h+=card('<div class="dcd-rows">'+A.det.map(function(x){ var t=SE[x.type]||SE.maison;
      return say(x.type==='maison'?'home':'dumb',t[1],long(x.date),t[0],x.note!==null?'<span class="wrc-n20" style="color:'+noteCol(x.note)+'">'+fmtSeances(x.note)+'<small>/20</small></span>':'<span class="dcd-lab">sans note</span>'); }).join('')+'</div>','wrc-list');
    if(d){ var mx=Math.max(A.v,A.prevV);
      h+=card('<div class="wrc-cmp"><span>Cette semaine</span>'+track(A.v/mx*100,'#4D9DFF')+'<b>'+fmtSeances(A.v)+'</b><span>Semaine d’avant</span>'+track(A.prevV/mx*100,'#6B7280')+'<b>'+fmtSeances(A.prevV)+'</b></div>'); }
    return {th:'blue',h:h};
  }
  // 3 · L'exécution
  function ft(f,t){ return '<span class="dac-ft" data-f="'+f+'">'+t+'</span>'; }
  function errCard(e,month){
    var w=e.w?kg(e.w)+NB+e.u:'', rp=e.reps?e.reps+NB+'reps':'la cible', kind=e.early&&e.early>=e.soft&&e.early>=e.hard?'early':e.soft>e.hard?'soft':'hard', t, b;
    if(kind==='early'){ t=e.early+' échec'+s(e.early)+' en série 1 ou 2';
      b='<div class="wrc-plan"><div><span>Série 1</span>'+ft('ok','OK')+'<small>2-3 en réserve</small></div><div><span>Série 2</span>'+ft('dur','Dur')+'<small>1 en réserve</small></div><div><span>Dernière</span>'+ft('echec','Échec')+'<small>au maximum</small></div></div>'
        +'<p class="wrc-p">'+(w?'À '+w+'. ':'')+'Encore à l’échec dès la série 1 sous '+rp+' : un cran en dessous.</p>'; }
    else if(kind==='soft'){ t=e.soft+' série'+s(e.soft)+' arrêtée'+s(e.soft)+' avant la cible';
      b='<p class="wrc-big">'+(w?'À '+w+', au':'Au')+' moins '+rp+' à chaque série.</p><p class="wrc-p">S’arrêter avant, sans échec, c’est laisser des reps.'+(month?'':' Si ça cale encore 2 séances, un cran en dessous.')+'</p>'; }
    else { t=e.hard+' vrai'+s(e.hard)+' raté'+s(e.hard)+', 3 reps ou plus sous la cible';
      b='<p class="wrc-big">Un cran sous '+(w||'ta référence')+', '+rp+' à toutes les séries.</p><p class="wrc-p">Tu retestes quand tout passe proprement.</p>'; }
    return card(say('target','#FFC94D',e.name,t)+b,'wrc-err');
  }
  function prCard(L,t){ return card(head('trophy','#E8B23A',t)+'<div class="dcd-rows">'+L.map(function(p){ var q=p.split(' → '); return '<div class="dcd-row"><span class="dcd-row__n">'+q[0]+'</span>'+(q[1]?'<b class="dcd-row__v wrc-gold">'+kg(q[1])+'</b>':'')+'</div>'; }).join('')+'</div>'); }
  function sExec(A){
    var n=A.avgNote, live=A.det.some(function(d){ return d.live; }), h='';
    h+=title('Ton exécution',n===null?'':n>=18?'En or : ton plan tenu presque partout.':n>=14?'Très bonne. Le détail dit où grappiller.':n>=12?'Correcte : quelques séries sorties du plan.':'Elle a coûté cher cette semaine.');
    if(n!==null) h+=noteCard('Moyenne de tes séances',n);
    if(A.prs.length) h+=prCard(A.prs,A.prs.length>1?'Records de la semaine':'Record de la semaine');
    if(A.topErrs.length) h+='<h3 class="wrc-st">À corriger la semaine prochaine</h3>'+A.topErrs.map(function(e){ return errCard(e); }).join('');
    else if(live) h+=card(say('check','#71FFB4','Aucune erreur récurrente','Séries menées au bout, charges respectées.'));
    else h+=card(say('timer','#A3AAB8','Pas de LiveUp cette semaine','Sans LiveUp, l’exécution ne se note pas.'));
    if(A.stretchCt) h+=card(say('arms','#3FD68A',A.stretchCt+' jour'+s(A.stretchCt)+' d’étirements','La posture se gagne là.'));
    return {th:'gold',h:h};
  }
  // 4 · Les muscles, rangés par palier (volTier : mêmes seuils que les barres)
  function sMuscles(A){
    var G={gold:['Zone gold','Le volume qui fait grandir. À tenir, pas à dépasser.'],ok:['Ça construit',''],low:['Ça entretient','2 séries de plus par séance et ça construit.'],blood:['Pas assez','À ce volume, le muscle ne progresse pas.'],over:['Trop','Au-delà de 25 séries, la récup ne suit plus.']};
    var by={gold:[],ok:[],low:[],blood:[],over:[]}, n=0;
    RADAR_GROUPS.forEach(function(g){ var v=A.vol[g.label]||0, t=volTier(g.label,v); by[t].push([g.label,v]); if(t==='gold'||t==='ok') n++; });
    var h=title('Tes muscles',A.det.length?(n?n+' muscle'+s(n)+' sur '+RADAR_GROUPS.length+' progresse'+(n>1?'nt':'')+' à ce volume.':'Aucun muscle au-dessus du seuil cette semaine.'):'Aucune série cette semaine.');
    ['over','gold','ok','low','blood'].forEach(function(t){ if(!by[t].length) return;
      h+=card('<div class="wrc-tier"><h3>'+G[t][0]+'</h3>'+(G[t][1]&&A.det.length?'<small>'+G[t][1]+'</small>':'')+'</div>'+by[t].sort(function(a,b){ return b[1]-a[1]; }).map(function(m){ var b=volBlueMin(m[0]), under=t==='low'||t==='blood';
        return '<div class="wrc-mus"><span>'+m[0]+'</span><div class="wrc-mus__b"><i style="width:'+Math.min(100,m[1]/25*100).toFixed(1)+'%"></i>'+(under?'<u style="left:'+(b/25*100).toFixed(1)+'%"></u>':'')+'</div><b>'+Math.round(m[1])+(under?'<small>/'+b+'</small>':'')+'</b></div>'; }).join(''),'','--c:'+TIER[t]); });
    return {th:'cyan',h:h};
  }
  // 5 · La nutrition (v5), le poids, puis ce qui reste à confirmer
  function macro(k,v,c){
    var n=WK.goalOf(k,WR&&WR.week); if(!n) return '';
    var ref=n.max||n.goal, over=n.kind==='target'&&v>ref, done=v!=null&&n.kind==='min'&&v>=n.goal;
    return '<div class="wrc-mac" style="--c:'+c+'"><span>'+n.lbl+'</span><b'+(over?' class="wrc-warn"':done?' class="wrc-up"':'')+'>'+(v!=null?nf(v):'—')+'<small>/'+nf(n.goal)+NB+n.u+'</small></b>'+track(v!=null?v/n.goal*100:0,c)+'</div>';
  }
  function crea(ws){
    var cw=ws>=CREA.NOTE_FROM?creaWeek(ws):null, t=todayStr(), D=[]; for(var i=0;i<7;i++){ var d=rankAddDays(ws,i); if(d<=t) D.push(d); }
    if(!D.length) return '';
    var sel=WR._cd&&D.indexOf(WR._cd)>=0?WR._cd:D[D.length-1], p=creaPrises(sel), tot=creaPrisesWeek(ws);
    return card('<div class="wrc-h">'+chip('pill','#3FD9FF')+'<h3>Créatine</h3>'+(cw?'<span class="dcd-frac">'+nf(cw.pts,2)+'<small>/2</small></span>':'<span class="dcd-frac">'+tot+'<small>/7</small></span>')+'</div>'
      +(cw?track(cw.noteSun,'#3FD9FF')+'<p class="wrc-p wrc-p--0">Réserve '+(cw.done?'dimanche soir':'à ce jour')+' : '+nf(cw.noteSun)+NB+'%. '+(cw.noteSun>=CREA.FULL?'Pleine.':'Pleine à '+CREA.FULL+NB+'%.')+'</p>':'')
      +'<div class="wrc-cd" role="tablist" aria-label="Jour à corriger">'+D.map(function(d){ var n=creaPrises(d); return '<button type="button" role="tab" aria-selected="'+(d===sel)+'" class="'+(d===sel?'sel':'')+(n?' on':'')+'" onclick="WRC.creaDay(\''+d+'\')"><b>'+n+'</b>'+DL[dowOf(d)]+'</button>'; }).join('')+'</div>'
      +'<div class="wrc-step wrc-step--in"><div class="wrc-say__t"><b>'+DOW[dowOf(sel)]+'</b><small>'+(p?p+' prise'+s(p)+' de 5'+NB+'g':'aucune prise')+'</small></div>'+pm(p,"creaRemovePrise('"+sel+"');wrRender()","creaAddPrise('"+sel+"');wrRender()",p<=0,p>=CREA_PRISES_MAX_DAY,'Prises de créatine, '+DOW[dowOf(sel)].toLowerCase())+'</div>');
  }
  function sNut(A,ws){
    var N=WK.nut(ws), g=WK.goalOf('kcal',ws), goal=g?g.goal:2700, k=N.avg.kcal, mx=Math.max(goal*1.15,N.high?N.high.kcal*1.05:0);
    var h=title('Ton carburant',N.noted?(N.kcalDays+' jour'+s(N.kcalDays)+' sur 7 '+(N.NZ.goal?'à l’objectif.':N.NZ.kcalHi!=null?'dans la zone.':'à '+nf(N.NZ.kcalLo)+NB+'kcal ou plus.')):'Aucun jour reçu de Yazio.');
    h+=card('<div class="dcd-hero__h"><span class="dcd-lab">Moyenne par jour</span><span class="dcd-lab">objectif '+nf(goal)+'</span></div><div class="dcd-hero__v">'+DACD.big(k!=null?nf(k):'—',k!=null?Math.round(k):null,'int','kcal')+'</div>'
      +week7(N.days.map(function(r,i){ var ok=!!r.kok; return {h:r.kcal!=null?Math.max(3,r.kcal/mx*100):0,bad:r.kcal!=null&&!ok,na:r.kcal==null,l:DL[i],txt:r.kcal!=null?nf(r.kcal/1000,1)+'k':r.fut?'&nbsp;':'—'}; }),(N.NZ.goal||N.NZ.kcalLo)/mx*100,nf(N.NZ.goal||N.NZ.kcalLo)));
    if(N.noted) h+=card(macro('glu',N.avg.glu,'#6FAEF0')+macro('prot',N.avg.prot,'#4CC88A')+macro('lip',N.avg.lip,'#E89A4A'),'wrc-macs');
    if(A&&A.bwDelta!=null&&A.bwEnd){ var W=WK.bwInfo(ws,A); h+=weight(A,W.r,W.good,W.msg,'cette semaine'); }
    h+=diags(WK.nutDiag(N));
    h+='<h3 class="wrc-st">À confirmer</h3>'+(ws>=CREA.LEGACY_TO?crea(ws):'')+card('<div class="dcd-rows">'
      +(ws<CREA.LEGACY_TO?stepper('shaker','pill','#3FD9FF','Créatine','jours sur 7',7):'')
      +(ws>=CREA.NOTE_FROM&&shakerOnWeek(ws)?stepper('shaker','cup','#71FFB4','Shaker','jours avec lait et collagène, objectif 5',7):'')
      +stepper('maison','pot','#FF9F5A','Plats maison','sur 14 repas, hors note',14)+'</div>','wrc-list');
    return {th:'ora',h:h};
  }
  // 5 bis · Semaines d'avant la v5 : les questions de l'époque
  function ask(field,k,c,t,hint,max){
    var b=''; for(var i=0;i<=max;i++) b+='<button type="button" class="'+(WR[field]===i?'on':'')+'" aria-pressed="'+(WR[field]===i)+'" onclick="wrSetCount(\''+field+'\','+i+')">'+i+'</button>';
    return card(say(k,c,t,hint)+'<div class="wrc-pick'+(max===3?' is-4':max===7?' is-8':'')+'">'+b+'</div>','','--c:'+c);
  }
  function sAsk(A,ws){
    var o=nutObjectives(ws), h=title('Ton carburant',WR.tracked?'Pré-rempli avec tes coches : confirme ou corrige.':'Réponds honnêtement.');
    if(WR.v3) h+=ask('maison','pot','#FF9F5A','Plats maison','sur 14 repas, objectif '+o.maison,14)+ask('shaker','pill','#3FD9FF','Jours de créatine','objectif '+o.shk+' sur 7',7)+ask('run','run','#D7F25A','Sorties course','objectif '+o.run+' par semaine',3);
    else h+=ask('pdj','sun','#FFC94D','Petits-déjeuners','objectif '+o.pdj+' ou plus',7)+ask('shaker','pill','#3FD9FF',o.shkLbl==='shakers'||/shaker/i.test(o.shkLbl)?'Shakers':'Jours de créatine','objectif '+o.shk+' ou plus',7)+ask('cardio','run','#D7F25A','Cardios','objectif '+o.cardio+', hors note',7);
    if(A.bwDelta!==null){ var W=wrBwInfo(A); h+=weight(A,W.rate,W.cls==='ok',W.msg,'cette semaine'); }
    return {th:'ora',h:h};
  }
  // 6 · Pas et sommeil
  function sAct(A,ws){
    var S=WK.act(ws), mx=Math.max(10000,S.best?S.best.v*1.05:0), eve=typeof WR_MORNING_FROM!=='undefined'&&ws>=WR_MORNING_FROM, G=TH.grn, V=TH.vio;
    var runOn=typeof RUN_NOTE_START!=='undefined'&&ws>=RUN_NOTE_START;
    var h=title('Hors de la salle',S.n?(S.sum>=S.goal?'Objectif de pas tenu.':'Il manque '+nf(S.goal-S.sum)+' pas sur la semaine.'):'Pas non reçus cette semaine.');
    h+=card(head('steps',G[0],'Pas','<span class="dcd-lab">sur '+nf(S.goal)+'</span>')+DACD.big(nf(S.sum),S.sum,'int','pas')
      +week7(S.steps.map(function(x,i){ return {h:x.v!=null?Math.max(3,x.v/mx*100):0,bad:x.v!=null&&x.v<1000,na:x.v==null,l:DL[i],txt:x.v!=null?nf(x.v/1000,1)+'k':x.fut?'&nbsp;':'—'}; }),S.goal/7/mx*100,nf(S.goal/7)),'','--th:'+G[0]+';--g1:'+G[1]+';--g2:'+G[2]);
    h+=card(head('moon',V[0],'Sommeil','<span class="dcd-lab">par nuit</span>')+DACD.big(S.avgM!=null?DACD.fmt(S.avgM,'hm'):'—',S.avgM,'hm')
      +week7(S.nights.map(function(x){ return {h:x.m!=null?Math.max(3,x.m/600*100):0,bad:x.m!=null&&x.m<420,na:x.m==null,l:DL[dowOf(eve?x.k:rankAddDays(x.k,1))],txt:x.m!=null?fr(x.m/60,1):'—'}; }),70,'7 h')
      +'<div class="wrc-two"><div><span class="dcd-lab">Coucher moyen</span><b>'+WK._hm(S.avgBed)+'</b></div><div><span class="dcd-lab">Nuits de 7 h ou plus</span><b>'+S.ok7+'<small>/7</small></b></div></div>','','--th:'+V[0]+';--g1:'+V[1]+';--g2:'+V[2]);
    h+=diags(WK.actDiag(S));
    h+='<h3 class="wrc-st">À confirmer</h3>'+card(stepper('run','run','#D7F25A','Course',runOn?'1 sortie compte 1 point':'hors note cette semaine-là',3),'wrc-list');
    return {th:'grn',h:h};
  }
  // 7 · Le verdict : la note, les trois piliers en anneaux, les leviers
  function ring(P){
    var m=P.off?['snow','#7FD3FF']:pilOf(P.l), p=P.off?0:Math.max(0,Math.min(100,P.p/P.m*100));
    return '<div class="wrc-ring" style="--c:'+m[1]+'"><span><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="bg" cx="20" cy="20" r="17.5"/>'+(p>0?'<circle class="fg" cx="20" cy="20" r="17.5" pathLength="100" stroke-dasharray="100" stroke-dashoffset="'+(100-p).toFixed(1)+'"/>':'')+'</svg>'+ic(m[0])+'</span><b>'+(P.off?'<small>hors note</small>':fr(P.p,1)+'<small>/'+P.m+'</small>')+'</b><em>'+P.l.split(' · ')[0]+'</em></div>';
  }
  function detail(D,B){
    return '<details class="dcd-card dcd-fold wrc-det"><summary>Le détail de la note</summary>'+D.pil.filter(function(P){ return !P.off; }).map(function(P){ return '<div class="wrc-det__p" style="--c:'+pilOf(P.l)[1]+'"><h4>'+P.l+'</h4>'
      +P.c.map(function(c){ return '<div class="dcd-crit"><span>'+WK._esc(c[0])+'</span><span class="dcd-crit__m">'+WK._esc(c[1])+'</span><span class="dcd-frac dcd-frac--sm">'+fr(c[2],1)+'<small>/'+c[3]+'</small></span></div>'; }).join('')+'</div>'; }).join('')
      +(B.scaled?'<p class="wrc-p">Total sur '+B.maxRaw+', ramené sur 20.</p>':'')+'</details>';
  }
  function sVerdict(A,ws){
    if(noteOff(ws)) return {th:'mint',h:title('Semaine hors note','Pas de note, pas de malus. Elle ne compte pas dans ta moyenne.')
      +hero('Séances',fmtSeances(A.v),'','','','is-s')+card(say('check','#71FFB4',noteOff(rankAddDays(ws,7))?'La semaine prochaine aussi est hors note':'La note reprend cette semaine','Tes séances et tes pesées restent enregistrées.'))};
    var B=bilanNoteWeek(ws), D=noteWeekDetail(B), n=B.note, gp=typeof noteGravOf==='function'?noteGravOf(rankAddDays(ws,-7)):null, dl=gp&&gp.note!=null?Math.round((n-gp.note)*10)/10:null;
    var h=title('Le verdict',n>=18?'Une semaine en or.':n>=14?'Grosse semaine. On enchaîne.':n>=11?'Semaine solide. La marche au-dessus se joue sur les détails.':n>=8?'Semaine en retrait : corrige le maillon faible dès lundi.':'Semaine ratée. Une séance programmée maintenant, et on repart.');
    h+=noteCard('Ta note',n,noteTag(n)||(dl!=null?'<span class="dcd-delta '+(dl>=0?'up':'dn')+'">'+(dl>0?'+':dl<0?'−':'= ')+fr(Math.abs(dl),1)+' <small>vs la semaine d’avant</small></span>':''));
    h+=card('<div class="wrc-rings">'+D.pil.map(ring).join('')+'</div>'+(D.malus.length?'<div class="dcd-rows wrc-mal">'+D.malus.map(function(m){ return '<div class="dcd-row"><span class="wrc-mal__i">'+ic('alert')+'</span><span class="dcd-row__n">'+WK._esc(m.l)+'</span><b class="dcd-row__v bad">−'+fr(m.p,1)+'</b></div>'; }).join('')+'</div>':''));
    if(B.v===5){
      var L=WK.levers(B,ws,A);
      if(L.length) h+='<h3 class="wrc-st">Tes '+(L.length>1?L.length+' leviers':'levier')+' pour la semaine prochaine</h3>'+card('<div class="dcd-rows">'+L.map(function(x){ var m=pilOf(x.pil);
        return '<div class="wrc-lev">'+chip(m[0],m[1])+'<div class="wrc-say__t"><div class="wrc-lev__h"><b>'+WK._esc(x.l)+'</b><em>+'+fr(x.lost,1)+' pt</em></div>'+(x.v?'<small>'+WK._esc(x.v)+'</small>':'')+'<p>'+WK._esc(x.a)+'</p></div></div>'; }).join('')+'</div>','wrc-list');
      else h+=card(say('check','#71FFB4','Rien à grappiller','Même plan la semaine prochaine.'));
    } else if(wrMissing()){
      h+=card(say('pencil','#FFC94D','Il manque tes réponses','La nutrition de cette semaine-là n’est pas déclarée.')+'<button type="button" class="dcd-btn wrc-btn" onclick="wrGoto(4)">Répondre</button>');
    } else {
      var w=A.comp.weeks.find(function(x){ return x.start===ws; })||A.w;
      h+='<h3 class="wrc-st">Ce qu’il faut en retenir</h3>'+card('<ul class="wrc-ul wrc-ul--0">'+wrMessages(w,A.comp,A.logs,0).slice(0,3).map(function(m){ return '<li><span>'+clean(m)+'</span></li>'; }).join('')+'</ul>');
    }
    return {th:'mint',h:h+detail(D,B)};
  }

  // ══════════ MOIS ══════════
  function month(body){
    var A=MR.A, i=MR.idx, dir=_mrDir; _mrDir='fwd';
    if(!MR._k) MR._k=++seq;
    var P=[mOpen,mLoads,mExec,mFuel,mVerdict][i](A);
    shell(body,{title:mrMonthLabel(A.mk),n:5,i:i,go:'mrGoto',close:'mrClose(false)',th:P.th,html:P.h,key:'mrc|'+MR._k+'|'+i,dir:dir,back:i?'mrGoto('+(i-1)+')':'',
      next:i<4?'mrGoto('+(i+1)+')':'mrClose(true)',white:i===4,cta:['C’est parti','Suivant','Suivant','Voir le verdict','Terminer'][i],sub:['','ton exécution','régularité et carburant','',''][i]});
  }
  function mOpen(A){
    var n=A.salle.length, has={}; A.salle.forEach(function(l){ has[l.date]=1; });
    var cal='<div class="wrc-cal" aria-hidden="true">'+DL.map(function(l){ return '<em>'+l.charAt(0).toUpperCase()+'</em>'; }).join(''), k; for(k=0;k<dowOf(A.mStart);k++) cal+='<span class="void"></span>';
    for(var d=A.mStart;d<=A.mEnd;d=rankAddDays(d,1)) cal+='<span'+(has[d]?' class="on"':'')+'>'+dayN(d)+'</span>';
    var st=[['Records',A.prs.length,'']]; if(A.avgNote!==null) st.push(['Moyenne',fmtSeances(A.avgNote),'/20']); if(A.tonnage>0) st.push(['Soulevé',nf(A.tonnage/1000,1),'t']);
    return {th:'mint',h:title(MR.replay?'Retour sur ton mois':'Un mois se ferme',n>=14?'Un mois de machine. Voyons ce que ça a construit.':n>=10?'Un vrai mois de travail. Voyons ce que ça a construit.':n>=6?'Un mois correct. Regardons où il t’a emmené.':'Un mois léger. Regardons quand même ce qu’il raconte.')
      +hero('Séances',num(n,n),'','',cal+'</div>')+(st.length>1||A.prs.length?DACD.stats(st):'')};
  }
  function loads(L,up){ return '<div class="dcd-rows">'+L.map(function(u){ return '<div class="dcd-row"><span class="dcd-row__n">'+u.name+'<small>'+nf(u.from,1)+' → '+nf(u.to,1)+NB+u.unite+'</small></span><b class="dcd-row__v'+(up?' wrc-up':'')+'">'+(u.d>0?'+':'−')+nf(Math.abs(u.d),1)+'</b></div>'; }).join('')+'</div>'; }
  function mLoads(A){
    var n=A.ups.length, h=title('Tes charges',n?'Le seul juge de paix.':'Aucune hausse ce mois-ci. Ça arrive, mais pas deux mois de suite.')+hero('Hausses de charge',num((n?'+':'')+n,n),'','','','is-s');
    if(n) h+=card(head('chart','#71FFB4','Montées du mois')+loads(A.ups,true));
    if(A.downs.length) h+=card(head('down','#A3AAB8','Recalages')+loads(A.downs)+'<p class="wrc-p">Recaler un poids, c’est une calibration honnête, pas une régression.</p>');
    return {th:'blue',h:h};
  }
  function mExec(A){
    var n=A.avgNote, h=title('Ton exécution',n===null?'':n>=15?'Un mois propre. C’est cette régularité qui fait les physiques.':n>=12?'Correcte dans l’ensemble. Les détails sont ta marge.':'Elle a fui ce mois-ci. On resserre.');
    if(n!==null) h+=noteCard('Moyenne du mois',n);
    if(A.prs.length) h+=prCard(A.prs.slice(0,4).map(function(p){ return p.label; }),A.prs.length+' record'+s(A.prs.length)+' en séance');
    if(A.topErrs.length) h+='<h3 class="wrc-st">Ce qui revient le plus</h3>'+A.topErrs.map(function(e){ return errCard(e,true); }).join('');
    else if(A.salle.length&&n!==null) h+=card(say('check','#71FFB4','Aucune erreur récurrente','Sérieux, et rare sur un mois.'));
    if(n===null) h+=card(say('timer','#A3AAB8','Pas de LiveUp ce mois-ci','Sans LiveUp, l’exécution ne se note pas.'));
    return {th:'gold',h:h};
  }
  function mFuel(A){
    var o=nutObjectives(A.mEnd), R=o.v===3?[['pot','#FF9F5A','Plats maison',A.mai],['pill','#3FD9FF','Créatine',A.shk],['run','#D7F25A','Courses',A.run]]:[['sun','#FFC94D','Petits-déjeuners',A.pdj],['pill','#3FD9FF',clean(o.shkLbl),A.shk],['run','#D7F25A','Cardios',A.crd]];
    R.push(['arms','#3FD68A','Jours d’étirements',A.stretchCt||0]);
    var h=title('Régularité et carburant',A.bestStreak>=2?'Jusqu’à '+A.bestStreak+' semaines d’affilée à 4 séances ou plus.':'')+DACD.stats([['Semaines à 4+',num(A.okW,A.okW),''],['Ratées',A.badW,''],['D’affilée',A.bestStreak,'']])
      +card('<div class="dcd-rows">'+R.map(function(r){ return say(r[0],r[1],r[2],'','<b class="wrc-n20">'+r[3]+'</b>'); }).join('')+'</div>','wrc-list');
    if(A.bwDelta!==null){ var W=mrBwInfo(A,o); h+=weight(A,A.bwDelta,W.cls==='ok',W.msg,'ce mois'); }
    return {th:'ora',h:h};
  }
  function mVerdict(A){
    var M=bilanNoteMonth(A.mk), n=M?M.note:null, best=null;
    A.logs.forEach(function(l){ if(l._mrNote!=null&&(!best||l._mrNote>best.note)) best={date:l.date,note:l._mrNote}; });
    var h=title('Le verdict',n==null?'':n>=18?'Mois en or. Encadre-le, et refais pareil.':n>=14?'Gros mois. Ça se construit exactement comme ça.':n>=11?'Mois solide. La marche au-dessus est à portée.':n>=8?'Mois en retrait : une priorité pour le prochain, pas cinq.':'Mois à oublier. On repart simple : '+getWeekGoal()+' séances.');
    if(M) h+=noteCard('Moyenne de '+M.weeks+' semaine'+s(M.weeks),n,noteTag(n));
    var R=[]; if(best) R.push(say('medal','#E8B23A','Meilleure séance',long(best.date),'<span class="wrc-n20" style="color:'+noteCol(best.note)+'">'+fmtSeances(best.note)+'<small>/20</small></span>'));
    if(A.prs.length) R.push(say('chart','#71FFB4',A.prs.length+' hausse'+s(A.prs.length)+' en séance',A.prs.slice(0,2).map(function(p){ return kg(p.label); }).join(', ')));
    if(A.tonnage>0) R.push(say('dumb','#4D9DFF','Tonnage du mois','','<b class="wrc-n20">'+nf(A.tonnage)+'<small>'+NB+'kg</small></b>'));
    if(R.length) h+='<h3 class="wrc-st">Records du mois</h3>'+card('<div class="dcd-rows">'+R.join('')+'</div>','wrc-list');
    return {th:'mint',h:h};
  }
  return {on:on,week:week,month:month,creaDay:function(d){ if(WR){ WR._cd=d; wrRender(); } }};
})();
