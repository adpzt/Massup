"use strict";
/* ═══ 🎯 TON CAP DE LA SEMAINE (17/12/2026) ═══
   Demande d'Adrien : « en début de semaine, une petite vidéo animation en plein écran, quand je fais le bilan, à la fin tu
   rajoutes : désormais passons à ça, ça, ça ». S'ouvre après le verdict du bilan de la semaine (wrToCap, app-7) et depuis
   l'alerte « Ton cap de la semaine » du Bilan tant qu'elle n'a pas été vue sur cet appareil.
   Tout est CALCULÉ : les objectifs de la veille (SAISON.cfg) comparés à ceux du jour k. Un palier ajouté dans saison.js
   (sèche comprise) apparaît donc ici sans rien écrire. Semaine sans changement : 2 ou 3 pages seulement.
   Aucune donnée enregistrée, sauf « vu » (localStorage massup_cap). Animations : transform et opacity seulement. */
var CAP=(function(){
  var FROM='2026-12-17', KEY='massup_cap', NB='\u00a0', S=null;
  var COL={kcal:'#FFB86B',lip:'#FFCB8A',glu:'#9CC8FF',prot:'#7EEBB5',poids:'#3FD9FF',lev:'#FFC94D',mint:'#71FFB4'};
  function nf(n,d){ return Number(n).toLocaleString('fr-FR',{minimumFractionDigits:d||0,maximumFractionDigits:d||0}).replace(/\s/g,NB); }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function dl(d){ var x=new Date(d+'T12:00:00'), n=x.getDate(); return (n===1?'1er':n)+' '+x.toLocaleDateString('fr-FR',{month:'long'}); }
  function ddiff(a,b){ return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5); }
  function calm(){ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function seen(){ try{ return localStorage.getItem(KEY)||''; }catch(e){ return '9999'; } }

  // ── Ce qui change entre la veille de k et k (fonction pure, testée) ──
  function plan(k){
    var a=SAISON.cfg(rankAddDays(k,-1)), b=SAISON.cfg(k), mon=rankMonday(k), P={k:k,mid:k!==mon,lbl:b.lbl,stab:!!b.stab,seche:b.id==='seche',start:a.lbl!==b.lbl,nut:{},n:0,poids:b.poids||null,rate:b.rate||null,plat:b.plat||null,txt:b.txt||''};
    ['kcal','lip','glu','prot'].forEach(function(m){ var o=a.nut[m], n=b.nut[m]; P.nut[m]={from:o.goal,to:n.goal,d:n.goal-o.goal,lo:n.low,hi:n.max}; if(n.goal!==o.goal) P.n++; });
    if(b.id==='seche'&&P.nut.kcal.lo==null) P.nut.kcal.lo=b.note.kcalLo;
    if(b.stab){ P.step=SAISON.PALIERS.filter(function(x){ return x.from<=k; }).length; P.steps=SAISON.PALIERS.length; P.left=ddiff(k,SAISON.START); }
    P.abdos=b.abdos||0;
    var g=4; try{ g=gelWeekGoal(mon); }catch(e){} P.goal=g;
    return P;
  }
  // L'alerte du Bilan : changement en cours de semaine → tout de suite ; un lundi → après le bilan validé, au plus tard le mardi
  function pending(){
    var t=todayStr(), mon=rankMonday(t), k=null; if(t<FROM) return null;
    var pf=SAISON.PALIERS.filter(function(x){ return x.from<=t&&x.from>mon; }).pop();
    if(pf&&SAISON.stab(t)) k=pf.from;
    else if(mon>=FROM&&(t>mon||(DB.rank&&DB.rank.weekly&&DB.rank.weekly[rankAddDays(mon,-7)]))) k=mon;
    return k&&k>seen()?{k:k,sub:k===mon?'semaine du '+dl(k):SAISON.cfg(k).lbl.toLowerCase()}:null;
  }
  function after(ws){ var m=rankAddDays(ws,7); return m>=FROM&&m===rankMonday(todayStr()); }

  // ── Pages ──
  function num(from,to,d){ return '<b class="cap-n" data-a="'+from+'" data-b="'+to+'" data-d="'+(d||0)+'">'+nf(to,d)+'</b>'; }
  function delta(d,u){ return d?'<span class="cap-d">'+(d>0?'+':'−')+nf(Math.abs(d))+NB+u+'</span>':'<span class="cap-d is-eq">inchangé</span>'; }
  // Échelle : la zone à tenir au milieu, un repère qui glisse de l'ancien objectif vers le nouveau
  function scale(lo,hi,from,to,dec,u){
    var sp=hi-lo, a=lo-sp*.6, b=hi+sp*.6, p=function(v){ return Math.max(2,Math.min(98,(v-a)/(b-a)*100)); };
    return '<div class="cap-sc" aria-hidden="true"><i class="cap-sc__z" style="left:'+p(lo).toFixed(1)+'%;width:'+(p(hi)-p(lo)).toFixed(1)+'%"></i><span class="cap-sc__m" style="--x0:'+p(from).toFixed(1)+'cqw;--x1:'+p(to).toFixed(1)+'cqw"><i></i></span>'
      +'<em style="left:'+p(lo).toFixed(1)+'%">'+nf(lo,dec)+'</em><em style="left:'+p(hi).toFixed(1)+'%">'+nf(hi,dec)+(u||'')+'</em></div>';
  }
  function row(i,c,l,v,s){ return '<li style="--i:'+i+';--c:'+c+'"><i></i><span>'+l+(s?'<small>'+s+'</small>':'')+'</span><b>'+v+'</b></li>'; }
  function pages(P,lev){
    var N=P.nut, L=[], k=N.kcal, l=N.lip, i=0;
    var when=P.mid?'Dès aujourd’hui':'Semaine du '+dl(P.k);
    var ttl=P.start?(P.seche?'La sèche<br>commence':P.lbl):P.n?'On descend<br>d’un cran':'Même plan,<br>on tient';
    if(!P.start&&P.n&&k.d>0) ttl='Nouveaux<br>objectifs';
    L.push({c:COL.mint,ms:3600,h:'<p class="cap-k">'+when+'</p><h2 class="cap-h">'+ttl+'</h2><p class="cap-p">'
      +(P.start&&P.stab?'La prise de masse est terminée. On tient le poids et on fait baisser les lipides, étape par étape.':P.stab?'Étape '+P.step+' sur '+P.steps+'. La sèche démarre dans '+P.left+' jours.':P.start?'Perdre du gras, garder la force.':P.lbl+'.')+'</p>'});
    if(k.d||P.start) L.push({c:COL.kcal,ms:4600,h:'<p class="cap-k">Calories par jour</p><div class="cap-v">'+num(k.from,k.to)+'<small>kcal</small></div>'+delta(k.d,'kcal')+(k.lo!=null&&k.hi!=null?scale(k.lo,k.hi,k.from,k.to,0):'')
      +'<p class="cap-p">'+(k.lo!=null&&k.hi!=null?'Une zone à tenir : ni au-dessus de '+nf(k.hi)+', ni en dessous de '+nf(k.lo)+'.':'')+(P.txt?' '+esc(P.txt):'')+'</p>'});
    if(l.d||P.start) L.push({c:COL.lip,ms:4600,h:'<p class="cap-k">Lipides, en moyenne sur la semaine</p><div class="cap-v">'+num(l.from,l.to)+'<small>g par jour</small></div>'+delta(l.d,'g')
      +(P.plat?'<div class="cap-duo"><div><b>'+P.plat.lVise+NB+'g</b><span>visés par plat</span></div><div><b>'+P.plat.lMax+NB+'g</b><span>au maximum</span></div></div>':'')
      +'<p class="cap-p">Une commande passe si la moyenne de la semaine tient. Jamais sous 55'+NB+'g.</p>'});
    if(P.n||P.start){ var ch=function(m,u){ var x=N[m]; return x.d?'<s>'+nf(x.from)+'</s> '+nf(x.to)+NB+u:nf(x.to)+NB+u; }, sb=function(x){ return x.d?'':'inchangé'; };
      L.push({c:COL.glu,ms:4200,h:'<p class="cap-k">Et le reste</p><ul class="cap-l">'+row(i++,COL.glu,'Glucides',ch('glu','g'),sb(N.glu))+row(i++,COL.prot,'Protéines',ch('prot','g'),sb(N.prot)+', plancher 140'+NB+'g')
        +(P.plat?row(i++,COL.kcal,'Par plat',nf(P.plat.kMin)+' à '+nf(P.plat.kMax),'kcal'):'')+(P.goal?row(i++,COL.mint,'Séances',String(P.goal),'dans la semaine'):'')+'</ul>'}); }
    if(P.seche&&P.start) L.push({c:'#C97BFF',ms:5200,h:'<p class="cap-k">Nouvelles règles</p><h2 class="cap-h cap-h--m">Ta note change</h2><ul class="cap-l cap-l--t">'+['Courir une fois par semaine rapporte 1 point','Exo abdos passé : noté 0','Abdos dans '+P.abdos+' séances par semaine','Journée sous 1'+NB+'000 pas : −0,5 point','Des jambes à chaque séance'].map(function(t,j){ return '<li style="--i:'+j+';--c:#C97BFF"><i></i><span>'+t+'</span></li>'; }).join('')+'</ul>'});
    if(P.start||P.step>1){
      if(P.poids){ var y=null; try{ y=WK.stabNow(); }catch(e){} if(y==null) y=76; var inz=Math.round(y*10)/10>=P.poids[0]&&Math.round(y*10)/10<=P.poids[1];
        L.push({c:COL.poids,ms:4400,h:'<p class="cap-k">Ton poids, moyenne sur 7 jours</p><div class="cap-v">'+num(y,y,1)+'<small>kg</small></div>'+scale(P.poids[0],P.poids[1],P.poids[0]-.3,y,1,NB+'kg')+'<p class="cap-p">'+(inz?'Tu es dans la zone. ':'')+'Stable entre '+nf(P.poids[0],1)+' et '+nf(P.poids[1],1)+'&nbsp;kg, c’est réussi.</p>'}); }
      else if(P.rate) L.push({c:COL.poids,ms:4400,h:'<p class="cap-k">Ton poids</p><h2 class="cap-h cap-h--m">'+nf(-P.rate[1],2)+' à '+nf(-P.rate[0],2)+NB+'kg<br>de moins par semaine</h2><p class="cap-p">Plus vite, tu perds du muscle.</p>'});
    }
    if(lev&&lev.l==='Assiduité') lev={l:lev.l,lost:lev.lost,a:'Bloque tes '+P.goal+' séances dans l’agenda maintenant, à jours fixes.'}; // l'objectif de CETTE semaine (gel compris), pas de la précédente
    if(lev) L.push({c:COL.lev,ms:5200,h:'<p class="cap-k">Ta priorité</p><h2 class="cap-h cap-h--m">'+esc(lev.l)+'</h2><span class="cap-d">+'+nf(lev.lost,1)+' point'+(lev.lost>=2?'s':'')+' à reprendre</span><p class="cap-p">'+esc(lev.a)+'</p>'});
    i=0;
    L.push({c:COL.mint,ms:0,end:1,h:'<p class="cap-k">'+(P.mid?'Jusqu’à dimanche':'Cette semaine')+'</p><h2 class="cap-h cap-h--m">Ton cap</h2><ul class="cap-l">'
      +row(i++,COL.kcal,'Calories',nf(k.to),k.lo!=null&&k.hi!=null?'de '+nf(k.lo)+' à '+nf(k.hi):'par jour')+row(i++,COL.lip,'Lipides',nf(l.to)+NB+'g','moyenne de la semaine')+row(i++,COL.glu,'Glucides',nf(N.glu.to)+NB+'g')+row(i++,COL.prot,'Protéines',nf(N.prot.to)+NB+'g')
      +(P.poids?row(i++,COL.poids,'Poids','stable',nf(P.poids[0],1)+' à '+nf(P.poids[1],1)+' kg'):'')+'</ul><button type="button" class="cap-go" onclick="CAP.close()">C’est parti</button>'});
    return L;
  }

  // ── Lecteur ──
  function open(k){
    if(S) close(true);
    k=k||rankMonday(todayStr());
    var ws=rankAddDays(rankMonday(k),-7), lev=null, P=plan(k);
    if(!P.mid) try{ var B=bilanNoteWeek(ws); lev=WK.levers(B,ws,wrAnalyze(ws))[0]||null; }catch(e){ console.warn('[MASSUP] cap, priorité :',e); }
    try{ if(k>seen()) localStorage.setItem(KEY,k); }catch(e){}
    var el=document.createElement('div'); el.className='cap'+(calm()?' is-calm':''); el.id='capOv'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Ton cap de la semaine');
    S={k:k,L:pages(P,lev),i:-1,el:el,raf:0,foc:document.activeElement,ovf:document.body.style.overflow};
    el.innerHTML='<div class="cap-f"><div class="cap-glow" aria-hidden="true"><i></i><i></i></div><div class="cap-bars" aria-hidden="true">'+S.L.map(function(){ return '<i><b></b></i>'; }).join('')+'</div>'
      +'<button type="button" class="cap-x" onclick="CAP.close()" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
      +'<div class="cap-st" aria-live="polite"></div><button type="button" class="cap-t cap-t--l" onclick="CAP.go(-1)" aria-label="Page précédente"></button><button type="button" class="cap-t cap-t--r" onclick="CAP.go(1)" aria-label="Page suivante"></button></div>';
    document.body.appendChild(el); document.body.style.overflow='hidden'; document.addEventListener('keydown',key);
    show(0);
  }
  function show(i){
    if(!S||i<0||i>=S.L.length) return;
    S.i=i; var p=S.L[i], st=S.el.querySelector('.cap-st');
    S.el.style.setProperty('--c',p.c); S.el.classList.toggle('is-end',!!p.end);
    st.innerHTML='<div class="cap-pg">'+p.h+'</div>';
    S.el.querySelectorAll('.cap-bars b').forEach(function(b,j){ b.style.transform='scaleX('+(j<i||p.end?1:0)+')'; });
    cancelAnimationFrame(S.raf); run(p,S.el.querySelectorAll('.cap-bars b')[i],[].slice.call(st.querySelectorAll('.cap-n')));
  }
  // Une horloge par page : les chiffres qui défilent et la barre d'avancée ; en arrière-plan, rAF s'arrête tout seul
  function run(p,bar,ns){
    var T=0, last=0, quiet=calm();
    if(quiet){ if(bar) bar.style.transform='scaleX(1)'; return; } // mouvement réduit : chiffres posés, on avance au doigt
    ns.forEach(function(n){ n.textContent=nf(+n.dataset.a,+n.dataset.d); });
    function tick(t){
      if(!S||S.L[S.i]!==p) return;
      T+=last?Math.min(60,t-last):0; last=t;
      var q=Math.max(0,Math.min(1,(T-650)/1100)), e=1-Math.pow(1-q,4);
      ns.forEach(function(n){ var a=+n.dataset.a, b=+n.dataset.b; n.textContent=nf(q>=1?b:a+(b-a)*e,+n.dataset.d); });
      if(p.ms){ bar.style.transform='scaleX('+Math.min(1,T/p.ms).toFixed(4)+')'; if(T>=p.ms) return show(S.i+1); }
      else if(q>=1) return;
      S.raf=requestAnimationFrame(tick);
    }
    S.raf=requestAnimationFrame(tick);
  }
  function go(d){ if(S) show(S.i+d); }
  function key(e){ if(e.key==='Escape') close(); else if(e.key==='ArrowRight') go(1); else if(e.key==='ArrowLeft') go(-1); }
  function close(now){
    if(!S) return; var s=S; S=null; cancelAnimationFrame(s.raf); document.removeEventListener('keydown',key); document.body.style.overflow=s.ovf;
    if(now===true||calm()) s.el.remove(); else { s.el.classList.add('is-out'); setTimeout(function(){ s.el.remove(); },300); }
    try{ if(s.foc&&s.foc.focus) s.foc.focus({preventScroll:true}); }catch(e){}
    try{ BILAN.render(); }catch(e){ console.warn('[MASSUP] cap :',e); }
  }
  return {open:open,close:close,go:go,pending:pending,after:after,plan:plan,_show:show,_n:function(){ return S?S.L.length:0; }};
})();
