"use strict";
/* Lecteur plein écran en pages (façon stories). Rien ne s'affiche avant OPEN (heure locale de l'appareil).
   Deux sortes de pages : calculées depuis DB (stats, à jour au dernier jour) et pages de texte, dont le contenu vient
   UNIQUEMENT de la table privée wrapped_content (RLS : son propriétaire) — aucun contenu personnel dans ce fichier (dépôt public).
   Sans ce contenu (table vide, hors ligne), les pages calculées forment une suite complète.
   Idée graphique : une police variable ; la graisse des lettres (100 → 900) suit la progression, page après page.
   Temps : une horloge par page (T, en ms). Le canvas et les chiffres lisent T dans tick(T) ; le texte est en CSS.
   Pause = l'horloge s'arrête et les animations CSS aussi. Aperçu de dev : WRAPPED.preview(données, options). */
var WRAPPED=(function(){
  var YEAR=2026, FROM='2026-02-01', TO='2026-12-31', OPEN='2027-01-01', TOP_END='2027-01-31';
  var K_C='massup_wr_c', K_AUTO='massup_wr_auto', K_POS='massup_wr_pos', K_SEEN='massup_wr_seen';
  var INK='#05070C', PAPER='#F2F5FA', MINT='#71FFB4', CYAN='#3FD9FF', BLUE='#5B7CFF', PUSH='#FF8452', PULL='#4D9DFF', LEGS='#C97BFF', GOLD='#FFC94D';
  var NB='\u00a0';
  var MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  var JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
  var MOTS=['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze'];
  // Exos présentés par leur nom court ; g = couleur de séance ; x2 = candidat à la page « doublé »
  var EXOS={dev_incline:['Développé incliné',PUSH,1],chestpress_v:['Chest press',PUSH,1],pecdeck:['Pec deck',PUSH,1],elev_lat:['Élévation latérale',PUSH,1],
    triceps_corde:['Triceps corde',PUSH,0],triceps_barre:['Triceps barre',PUSH,0],shoulder_press:['Shoulder press',PUSH,0],cable_fly:['Écarté poulie',PUSH,0],dev_militaire:['Développé militaire',PUSH,0],seated_dips:['Dips machine',PUSH,0],
    tirage_vert:['Tirage vertical',PULL,1],rowing_pb:['Rowing poulie',PULL,1],rowing_uni:['Rowing unilatéral',PULL,0],rowing_appui:['Rowing appui',PULL,0],tirage_pulldown:['Pulldown',PULL,0],face_pull:['Face pull',PULL,0],
    curl_halt:['Curl haltères',PULL,0],curl_marteau:['Curl marteau',PULL,0],curl_marteau_croise:['Marteau croisé',PULL,0],curl_incline_neutre:['Curl incliné',PULL,0],curl_corde:['Curl corde',PULL,0],traction_assist:['Tractions',PULL,0],shrug_halt:['Shrugs',PULL,0],
    leg_press:['Presse à cuisses',LEGS,1],leg_ext:['Leg extension',LEGS,1],leg_curl:['Leg curl',LEGS,0],hip_thrust:['Hip thrust',LEGS,0],mollets:['Mollets',LEGS,1],abduct:['Abducteurs',LEGS,0],adduct:['Adducteurs',LEGS,0]};

  // ── Petits outils ──
  function pad(n){ return String(n).padStart(2,'0'); }
  function iso(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
  function D(s){ return new Date(s+'T12:00:00'); }
  function days(a,b){ return Math.round((D(b)-D(a))/864e5); }
  function addD(s,n){ var d=D(s); d.setDate(d.getDate()+n); return iso(d); }
  function dl(s){ var d=D(s), n=d.getDate(); return (n===1?'1er':n)+NB+MOIS[d.getMonth()]; }
  function nf(v,dec){ dec=dec||0; return Number(v).toLocaleString('fr-FR',{minimumFractionDigits:dec,maximumFractionDigits:dec}).replace(/[\u202f\u2009\s]/g,NB); }
  function kg(v){ return nf(v,Math.abs(v-Math.round(v))<.001?0:(Math.abs(v*10-Math.round(v*10))<.001?1:2)); }
  function mot(n){ return MOTS[n]||String(n); }
  function cap(s){ return s.charAt(0).toUpperCase()+s.slice(1); }
  function typo(s){ return String(s==null?'':s).replace(/ ([»?!:;])/g,NB+'$1').replace(/« /g,'«'+NB).replace(/(\d) (?=\S)/g,'$1'+NB); }
  function esc(s){ return typo(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }).replace(/\n/g,'<br>'); }
  function hm(m){ m=((Math.round(m)%1440)+1440)%1440; return Math.floor(m/60)+NB+'h'+NB+pad(m%60); }
  function cl(x){ return x<0?0:x>1?1:x; }
  function sg(t,a,b){ return cl((t-a)/(b-a)); }
  function lp(a,b,k){ return a+(b-a)*k; }
  function eo(k){ return k>=1?1:1-Math.pow(2,-10*k); }             // sortie expo
  function io(k){ return k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2; }     // aller-retour cubique
  function ob(k){ var c=1.9; return 1+(c+1)*Math.pow(k-1,3)+c*Math.pow(k-1,2); } // dépasse puis revient
  function rnd(i){ var h=Math.imul((Math.floor(i*8)+1)^0x9E3779B9,0x85EBCA6B); h=Math.imul(h^(h>>>13),0xC2B2AE35); return ((h^(h>>>16))>>>0)/4294967296; }
  function ls(k,v){ try{ if(v===undefined) return localStorage.getItem(k); if(v===null) localStorage.removeItem(k); else localStorage.setItem(k,v); }catch(e){} return null; }
  function rm(){ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function typeOf(l){ var s=(l.sessions||[]).join(' '); return /\bs1\b/.test(s)?'push':/\bs2\b/.test(s)?'pull':/\bs3\b/.test(s)?'legs':'autre'; }
  var TC={push:PUSH,pull:PULL,legs:LEGS,autre:MINT};

  // ── Chiffres (fonction pure : base + contenu → tout ce que les pages affichent) ──
  function stats(db,c){
    c=c||{}; db=db||{};
    var inY=function(d){ return d>=FROM&&d<=TO; }, dep=c.departs||{}, exclu=c.exclure||[], hid=db.recHidden||{};
    var st={name:(db.profile&&db.profile.name)||''};
    var isCardio=function(k){ return /^cardio_/.test(k); };
    // Séances : tout sauf course seule, cardio seul et routine maison
    var logs=(db.logs||[]).filter(function(l){
      if(!l||!l.date||!inY(l.date)||l.sport==='course') return false;
      var s=l.sessions||[]; if(s.indexOf('sm')>=0) return false;
      return s.some(function(x){ return x.indexOf('exo:')!==0||!isCardio(x.slice(4)); });
    }).sort(function(a,b){ return a.date<b.date?-1:a.date>b.date?1:0; });
    st.logs=logs.map(function(l){ return {d:l.date,t:typeOf(l)}; });
    st.n=logs.length; st.first=logs.length?logs[0].date:null; st.last=logs.length?logs[logs.length-1].date:null;
    // Poids
    var bw=(db.bodyWeight||[]).filter(function(b){ return b&&inY(b.date)&&parseFloat(b.weight_kg)>0; }).map(function(b){ return {d:b.date,v:parseFloat(b.weight_kg)}; }).sort(function(a,b){ return a.d<b.d?-1:1; });
    st.bw=bw;
    if(bw.length>1){
      st.w0=bw[0].v; st.w1=bw[bw.length-1].v; st.gain=Math.round((st.w1-st.w0)*10+1e-6)/10; st.mois=Math.max(1,Math.round(days(bw[0].d,bw[bw.length-1].d)/30.4));
      st.caps=[]; for(var p=Math.ceil((st.w0+.01)/5)*5;p<=Math.max.apply(null,bw.map(function(b){return b.v;}));p+=5) (function(p){ var f=bw.find(function(b){ return b.v>=p; }); if(f) st.caps.push({v:p,d:f.d}); })(p);
    }
    // Pas (depuis la première séance)
    var H=db.health||{}, tot=0, best=null;
    Object.keys(H).forEach(function(d){ if(!inY(d)||(st.first&&d<st.first)) return; var h=H[d]||{}, s=Number(h.steps!=null?h.steps:h.ms)||0; tot+=s; if(s>0&&(!best||s>best.v)) best={d:d,v:s}; });
    st.pas={tot:tot,best:best};
    // Séries détaillées
    var sets=0,reps=0,fail=0,ton=0,exo={},jour={},max={},det=null,min=0,nmin=0,notes=[],hrs=[];
    logs.forEach(function(l){
      var lv=l.live, hasSets=false, t0=null;
      if(lv&&lv.exos) lv.exos.forEach(function(x){
        if(!x||!x.key||isCardio(x.key)) return;
        var u=String(x.unite||''), kgs=/^kg/.test(u)&&!/_assist$/.test(x.key), two=/main|côté/.test(u), h=hid[x.key]&&hid[x.key][String(l.id)]&&hid[x.key][String(l.id)].h, n=0;
        (x.sets||[]).forEach(function(s){
          var r=Number(s.reps)||0, w=Number(s.w!=null?s.w:x.w)||0; if(!r) return;
          hasSets=true; n++; sets++; if(x.cnt!=='s'&&u!=='s') reps+=r; if(s.feel==='echec') fail++;
          if(s.t&&(t0==null||s.t<t0)) t0=s.t;
          if(kgs){ var v=w*r*(two?2:1); ton+=v; jour[l.date]=(jour[l.date]||0)+v; if(!h&&r>=8&&(!max[x.key]||w>max[x.key].w)) max[x.key]={w:w,d:l.date,u:two}; }
        });
        if(n>=2) (exo[x.key]=exo[x.key]||{n:0,s:0}).n++, exo[x.key].s+=n;
      });
      if(hasSets&&(!det||l.date<det)) det=l.date;
      if(lv&&lv.note20!=null) notes.push({d:l.date,n:Number(lv.note20),t:typeOf(l)});
      var du=Number(l.duration_min)||0; if(du>0&&du<300){ min+=du; nmin++; }
      if(hasSets&&du>0&&du<300&&/^\d\d:\d\d$/.test(l.time||'')){ var e=+l.time.slice(0,2)*60+ +l.time.slice(3); hrs.push({d:l.date,a:e-du,b:e,t:typeOf(l)}); } // l.time = heure de fin
    });
    st.det=det; st.sets=sets; st.reps=reps; st.fail=fail; st.ton=ton; st.min=min; st.notes=notes; st.hrs=hrs;
    Object.keys(jour).forEach(function(d){ if(!st.maxJ||jour[d]>st.maxJ.v) st.maxJ={d:d,v:jour[d]}; });
    st.top=Object.keys(exo).filter(function(k){ return EXOS[k]; }).map(function(k){ return {k:k,l:EXOS[k][0],c:EXOS[k][1],n:exo[k].n,s:exo[k].s}; }).sort(function(a,b){ return b.n-a.n||b.s-a.s; }).slice(0,5);
    // Départ → meilleure charge tenue sur 8 reps ou plus
    var W=db.weights||{}, startOf=function(k){
      if(dep[k]!=null) return Number(dep[k]);
      var a=(W[k]||[]).filter(function(e){ return e&&e.date&&Number(e.val)>0; }).sort(function(a,b){ return a.date<b.date?-1:1; })[0];
      return a&&st.first&&days(st.first,a.date)<=21?Number(a.val):null;
    };
    st.start={}; Object.keys(EXOS).forEach(function(k){ var v=startOf(k); if(v) st.start[k]=v; });
    st.lifts=Object.keys(EXOS).filter(function(k){ return EXOS[k][2]&&exclu.indexOf(k)<0&&st.start[k]&&max[k]&&max[k].w>st.start[k]; })
      .map(function(k){ return {k:k,l:EXOS[k][0],c:EXOS[k][1],a:st.start[k],b:max[k].w,u:max[k].u,r:max[k].w/st.start[k]}; }).sort(function(a,b){ return a.r-b.r; });
    st.dbl=st.lifts.filter(function(x){ return x.r>=2; });
    // Tractions : assistance (moins = mieux)
    var ta=(W.traction_assist||[]).filter(function(e){ return e&&inY(e.date)&&Number(e.val)>0; }).sort(function(a,b){ return a.date<b.date?-1:1; });
    if(ta.length>1){ var lo=ta.reduce(function(m,e){ return Number(e.val)<Number(m.val)?e:m; }); if(Number(ta[0].val)-Number(lo.val)>=5) st.tr={a:Number(ta[0].val),da:ta[0].date,b:Number(lo.val),db:lo.date}; }
    return st;
  }
  // Jetons {{…}} des textes privés
  function fill(s,st){ return String(s==null?'':s).replace(/\{\{(\w+)\}\}/g,function(m,k){
    var v={prenom:st.name,depart:st.w0!=null?kg(st.w0):'',poids:st.w1!=null?kg(st.w1):'',gain:st.gain!=null?kg(st.gain):'',seances:st.n,mois:mot(st.mois||0),tonnes:nf(Math.floor(st.ton/1000)),echecs:nf(st.fail),series:nf(st.sets)}[k]; return v!=null?v:m; }); }

  // ── Texte cinétique : un masque par mot ; *mot* = en menthe ──
  function T(txt,o){ o=o||{}; var d=o.d||0, s=o.s==null?70:o.s;
    return '<span class="t '+(o.k||'')+' '+(o.c||'')+'"'+(o.st?' style="'+o.st+'"':'')+'>'+typo(txt).split(' ').map(function(w,i){ var m=/^\*(.+?)\*(.*)$/.exec(w);
      return '<span class="w"><span style="--d:'+(d+i*s)+'ms">'+(m?'<span class="mint">'+esc(m[1])+'</span>'+esc(m[2]):esc(w))+'</span></span>'; }).join(' ')+'</span>'; }
  function A(h,d,c){ return '<div class="a '+(c||'')+'" style="--d:'+d+'ms">'+h+'</div>'; }
  function canvas(el){ var c=el.querySelector('canvas.full'), r=el.getBoundingClientRect(), k=Math.min(2,window.devicePixelRatio||1); c.width=Math.round(el.clientWidth*k); c.height=Math.round(el.clientHeight*k); var x=c.getContext('2d'); x.setTransform(k,0,0,k,0,0); return {x:x,W:el.clientWidth,H:el.clientHeight}; }
  function font(x,w,s){ x.font=Math.round(w)+' '+s.toFixed(1)+'px WrT, system-ui, sans-serif'; }
  function safeTop(el){ return parseFloat(getComputedStyle(el.querySelector('.wr-c')||el).top)||90; }
  function rr(x,a,b,w,h,r){ r=Math.max(0,Math.min(r,w/2,h/2)); x.beginPath(); x.moveTo(a+r,b); x.arcTo(a+w,b,a+w,b+h,r); x.arcTo(a+w,b+h,a,b+h,r); x.arcTo(a,b+h,a,b,r); x.arcTo(a,b,a+w,b,r); x.closePath(); }
  function mix(a,b,k){ var f=function(h){ return [1,3,5].map(function(i){ return parseInt(h.substr(i,2),16); }); }, p=f(a), q=f(b); return 'rgb('+p.map(function(v,i){ return Math.round(lp(v,q[i],k)); }).join(',')+')'; }
  function sigCol(k){ return k<.55?mix(MINT,CYAN,k/.55):mix(CYAN,BLUE,(k-.55)/.45); }

  // ══════════ PAGES ══════════
  // {dur, bg, fg, ui (couleur des barres), in (transition), ok(st,c), html(st,c), run(el,st,c) → tick(T), say(st,c)}
  var P={};

  P.ouverture={dur:6600,cls:'p-ouv',in:'cut',hit:[0,400,800,1200],say:function(st){ return 'Ton année 2026'+(st.name?', '+st.name:''); },
    html:function(st){ return '<div class="au" style="--a1:rgba(91,124,255,.55);--a2:rgba(113,255,180,.28)"></div><canvas class="full"></canvas><div class="wr-c"><div class="sp"></div>'
      +'<div style="--w:900">'+T('Ton année'+(st.name?',':'.'),{d:3700,k:'gr',c:'xl'})+(st.name?T(st.name+'.',{d:3950,k:'gr',c:'xl mint'}):'')+'</div>'
      +A('<p class="m soft" style="margin-top:2.6cqh">'+(st.mois?cap(mot(st.mois))+' mois, une prise de masse.<br>':'')+'Aucun chiffre inventé.</p>',4500)+'<div style="height:26cqh"></div></div>'; },
    run:function(el){ var c=canvas(el), x=c.x, W=c.W, H=c.H, S=Math.min(W*.8,H*.45), G=['2','0','2','6'], col=[MINT,'#58ECDA',CYAN,BLUE], px=[.27,.75,.27,.75], py=[.27,.27,.75,.75];
      return function(T0){ x.clearRect(0,0,W,H); if(T0>4150) return;
        var z=sg(T0,3050,4100), Z=1+Math.pow(z,3.2)*46; // zoom à travers le zéro
        x.save(); var ox=W*px[1], oy=H*(py[1]+.005); x.translate(ox,oy); x.scale(Z,Z); x.translate(-ox,-oy); x.textAlign='center'; x.textBaseline='alphabetic';
        for(var i=0;i<4;i++){ var t=T0-i*400; if(t<0) continue; var e=eo(cl(t/500)), m=io(sg(T0,1500+i*110,2700+i*110)), beat=T0<1600?Math.exp(-t/160)*.1:0;
          x.save(); x.beginPath(); x.rect(W*(i%2?.5:0)-4,H*(i>1?.5:0),W*.5+8,H*.5); if(Z<1.02) x.clip();
          font(x,lp(100,900,m),S*(1+beat)); x.fillStyle=col[i]; x.fillText(G[i],W*px[i],H*py[i]+S*.365+(1-e)*H*.5*(i%2?1:-1)); x.restore(); }
        x.restore(); }; }};

  P.premier={dur:6000,cls:'p-pre',in:'iris',bg:PAPER,fg:INK,ui:INK,ok:function(st){ return !!st.first; },hit:[1600,1850,2100],
    say:function(st){ return 'Première séance notée : '+dl(st.first); },
    html:function(st,c){ var d=D(st.first), o=c.premier||{}, L=['dev_incline','chestpress_v','tirage_vert'].filter(function(k){ return st.start[k]; }), mx=Math.max.apply(null,L.map(function(k){ return st.start[k]; }));
      return '<div class="wr-c"><p class="m">'+T(cap(JOURS[d.getDay()])+',',{d:250})+'</p><div class="n day" style="margin-top:2.4cqh"><span class="a" style="display:inline-block;--d:420ms">'+d.getDate()+'</span></div>'
        +'<p class="h" style="--w:200;margin-top:1.6cqh">'+T((d.getDate()===1?'er ':'')+MOIS[d.getMonth()]+'.',{d:700})+'</p>'+A('<p class="m" style="margin-top:2cqh">'+esc(o.note||'Première séance notée.')+'</p>',1050)
        +'<div class="sp"></div>'+(L.length?'<div class="plates">'+L.map(function(k,i){ var s=lp(21,33,Math.sqrt(st.start[k]/mx)-.3); return '<div class="plate"><b style="--c:'+[PUSH,MINT,PULL][i]+';--d:'+(1150+i*250)+'ms;width:min('+s+'cqw,'+(s/2)+'cqh);height:min('+s+'cqw,'+(s/2)+'cqh);font-size:min('+(s*.4)+'cqw,'+(s*.2)+'cqh)">'+kg(st.start[k])+'</b><span class="a" style="--d:'+(1900+i*250)+'ms">'+EXOS[k][0]+'</span></div>'; }).join('')+'</div>'
        +A('<p class="k" style="margin-top:2.6cqh">Tes premières charges, en kilos.'+(st.start.dev_incline?' L’incliné, par main.':'')+'</p>',2900):'')+'</div>'; }};

  P.calme={dur:6600,cls:'p-cal',in:'fade',say:function(st,c){ return (c.lignes||[]).join(' '); },
    html:function(st,c){ var L=c.lignes||[], at=600; return '<div class="ray"></div><div class="wr-c">'+L.map(function(s,i){ var h='<p class="h" style="--w:'+(i===L.length-1?400:200)+'">'+T(fill(s,st),{d:at,s:110,k:'fa'})+'</p>'; at+=1500; return h; }).join('')+'</div>'; }};

  P.seances={dur:7000,cls:'p-sea',in:'up',ok:function(st){ return st.n>=10; },say:function(st){ return st.n+' séances'; },
    html:function(st){ var r=days(st.first,TO<iso(new Date())?TO:st.last)/st.n; return '<canvas class="full"></canvas><div class="wr-c"><p class="m a" style="--d:200ms">Chaque point, un jour.<br><span class="mint">Chaque couleur, une séance.</span></p><div class="sp"></div>'
      +'<div style="--w:300">'+T('séances.',{d:4700,c:'xl'})+'</div>'+A('<p class="m soft" style="margin-top:2cqh">Une tous les '+nf(r,1)+' jours, du '+dl(st.first)+' au '+dl(st.last)+'.</p>',5000)+'</div>'; },
    run:function(el,st){ var c=canvas(el), x=c.x, W=c.W, H=c.H, m0=D(st.first); m0.setDate(m0.getDate()-((m0.getDay()+6)%7)); var s0=iso(m0), N=days(s0,TO)+1, cols=14, rows=Math.ceil(N/cols);
      var top=safeTop(el)+H*.085, bot=H*.93, gx=(W*.872)/cols, gy=Math.min((bot-top)/rows,gx*1.12), R=Math.min(gx,gy)*.3, by={};
      st.logs.forEach(function(l){ by[l.d]=l.t; });
      var pos=function(i){ return [W*.064+gx*(i%cols+.5),top+gy*(Math.floor(i/cols)+.5)]; };
      // cible : le nombre de séances écrit en points
      var o=document.createElement('canvas'); o.width=Math.round(W); o.height=Math.round(H*.5); var y=o.getContext('2d'), s=String(st.n), fs=Math.min(W*.62,H*.36), q=[];
      font(y,700,fs); while(y.measureText(s).width>W*.9&&fs>20){ fs*=.95; font(y,700,fs); } y.textAlign='center'; y.textBaseline='middle'; y.fillStyle='#fff'; y.fillText(s,W/2,H*.25);
      var im=y.getImageData(0,0,o.width,o.height).data, g=Math.max(5,W*.0165); for(var a=0;a<o.height;a+=g) for(var b=0;b<o.width;b+=g) if(im[(Math.floor(a)*o.width+Math.floor(b))*4+3]>120) q.push([b,a+H*.2]);
      var S=[]; for(var i=0;i<N;i++){ var d=addD(s0,i); if(by[d]) S.push({i:i,c:TC[by[d]]}); }
      q.sort(function(a,b){ return a[0]-b[0]; });
      return function(T0){ x.clearRect(0,0,W,H); var f=sg(T0,500,3300)*N, mo=T0-3500, n=0;
        x.fillStyle='rgba(242,245,250,'+(.17*(1-sg(mo,0,500)))+')';
        if(mo<500) for(var i=0;i<N;i++){ var d=addD(s0,0); if(i<days(s0,st.first)) continue; var p=pos(i), k=ob(cl((f-i)/10+.2)); x.beginPath(); x.arc(p[0],p[1],R*.42*cl(k),0,7); x.fill(); }
        S.forEach(function(e,j){ var t=f-e.i; if(t<=0) return; n++; if(mo>0) return; var p=pos(e.i), k=ob(cl(t/9)), fl=Math.exp(-t/7); x.fillStyle=e.c; x.beginPath(); x.arc(p[0],p[1],R*(k+fl*1.5),0,7); x.fill(); });
        if(mo>0){ q.forEach(function(t,j){ var e=S[Math.floor(j*S.length/q.length)], p=pos(e.i), k=io(cl((mo-rnd(j)*420)/850)), w=Math.sin(k*Math.PI)*W*.16*(rnd(j+9)-.5); x.fillStyle=e.c; x.beginPath(); x.arc(lp(p[0],t[0],k)+w,lp(p[1],t[1],k)+w*.6,lp(R,g*.43,k)*(1+.12*Math.sin(T0/260+t[0]/30)*k),0,7); x.fill(); }); }
      }; }};

  P.pas={dur:6600,cls:'p-pas',in:'side',bg:CYAN,fg:INK,ui:INK,ok:function(st){ return st.pas.best&&st.pas.best.v>=8000; },say:function(st){ return nf(st.pas.best.v)+' pas le '+dl(st.pas.best.d); },
    html:function(st,c){ var o=c.pas||{}, r=''; for(var i=0;i<9;i++) r+='<div style="--s:'+(7+i%3*2)+'s;--st:'+(14+i%3*4)+'" data-t="'+new Array(25).join('pas&#160;')+'"></div>';
      return '<div class="mq">'+r+'</div><div class="wr-c">'+(o.titre?'<div class="slab" style="padding-top:0;padding-bottom:1.4cqh"><p class="h" style="--w:300">'+T(o.titre,{d:250})+'</p></div>':'')+'<div class="sp"></div><div class="slab"><div class="n" data-fit=".872" data-fw="400" data-txt="'+nf(st.pas.best.v)+'" style="--w:300"><span class="odo">0</span></div>'
        +A('<p class="m" style="margin-top:2cqh">pas en un jour, le '+dl(st.pas.best.d)+'.<br>Ton record de l’année.</p>',1300)+'</div><div class="sp"></div>'
        +A('<div class="slab" style="margin-bottom:calc(var(--pb)*-1);padding-bottom:var(--pb)"><p class="m">'+esc(o.note?fill(o.note,st):nf(st.pas.tot/1e6,1)+' million'+(st.pas.tot>=2e6?'s':'')+' de pas depuis ta première séance.')+'</p></div>',o.note?2500:1900)+'</div>'; },
    run:function(el,st){ var o=el.querySelector('.odo'), v=st.pas.best.v; o.textContent=nf(v); return function(T0){ o.textContent=nf(Math.round(v*eo(sg(T0,350,2100)))); o.style.fontWeight=Math.round(lp(100,400,sg(T0,350,2100))); }; }};

  P.fissure={dur:10000,cls:'p-fis',in:'cut',bg:'#071022',hit:[1150],say:function(st,c){ return [c.mot].concat(c.lignes||[]).concat([c.fin]).join('. '); },
    html:function(st,c){ var w=esc(c.mot||''), at=1900; return '<div class="au" style="--a1:rgba(120,170,255,.42);--a2:rgba(30,70,160,.5)"></div><div class="wr-c"><div style="height:7cqh"></div><div class="crk"><span class="n wd ha" data-fit=".86" data-fw="600">'+w+'</span><span class="n wd hb" data-fit=".86" data-fw="600" aria-hidden="true">'+w+'</span>'
      +'<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="62,0 55,27 61,39 46,48 53,60 41,100" fill="none" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg></div>'
      +'<div style="display:flex;flex-direction:column;gap:2.4cqh">'+(c.lignes||[]).map(function(s){ var h='<p class="m">'+T(fill(s,st),{d:at,s:45})+'</p>'; at+=1150; return h; }).join('')+'</div><div class="sp"></div><p class="h" style="--w:600">'+T(fill(c.fin,st),{d:Math.max(5600,at+300),s:90})+'</p>'+(c.note?A('<p class="k soft" style="margin-top:2.2cqh">'+esc(fill(c.note,st))+'</p>',6900):'')+'</div>'; },
    run:function(el){ var a=el.querySelector('.ha'), b=el.querySelector('.hb'), l=el.querySelector('polyline');
      return function(T0){ var k=eo(sg(T0,1150,1700)), back=io(sg(T0,5200,5900)), q=k*(1-back), sh=T0>1150&&T0<1500?Math.sin(T0*.12)*(1500-T0)/90:0;
        a.style.transform='translate3d('+(-3.2*q+sh)+'cqw,'+(1.1*q)+'cqh,0) rotate('+(-4*q)+'deg)'; b.style.transform='translate3d('+(3.4*q-sh)+'cqw,'+(-1.2*q)+'cqh,0) rotate('+(3.4*q)+'deg)';
        l.setAttribute('stroke-dashoffset',String(1-sg(T0,950,1250))); l.style.opacity=1-back; }; }};

  P.effacement={dur:9200,cls:'p-eff',in:'up',bg:'#000',hit:[1700],say:function(st,c){ return (c.lignes||[]).concat([c.fin]).join(' '); },
    html:function(st,c){ var at=3300; return '<canvas class="full"></canvas><div class="wr-c"><div class="sp"></div><div style="display:flex;flex-direction:column;gap:2.4cqh">'+(c.lignes||[]).map(function(s){ var h='<p class="m" style="font-weight:400">'+T(fill(s,st),{d:at,s:40})+'</p>'; at+=1050; return h; }).join('')
      +'</div><p class="xl" style="--w:800;margin-top:4cqh">'+T(fill(c.fin,st),{d:at+350,s:120,k:'gr'})+'</p><div class="sp"></div></div>'; },
    run:function(el,st){ var c=canvas(el), x=c.x, W=c.W, H=c.H, R=[], ks=Object.keys(st.start), fs=Math.max(11,W*.036), lh=fs*1.72, n=Math.floor((H-70)/lh);
      for(var i=0;i<n;i++){ var k=ks[i%Math.max(1,ks.length)], v=k?st.start[k]+Math.floor(i/Math.max(1,ks.length))*2:20+i; R.push([k?EXOS[k][0]:'Séance '+(i+1),kg(v)+NB+'kg',(8+Math.floor(rnd(i)*5))+' · '+(8+Math.floor(rnd(i+3)*4))+' · '+(6+Math.floor(rnd(i+5)*4))]); }
      return function(T0){ x.clearRect(0,0,W,H); font(x,400,fs); x.textBaseline='middle'; var del=Math.pow(sg(T0,1700,2950),1.6)*n;
        R.forEach(function(r,i){ if(T0<i*26) return; var left=n-i-del; if(left<=0) return; var y=70+lh*(i+.5), gl=left<2.6, dx=gl?(rnd(i+Math.floor(T0/45))-.5)*W*.3:0; // effacé du bas vers le haut
          x.fillStyle=gl?(rnd(i)>.5?PUSH:CYAN):'rgba(242,245,250,.66)'; x.textAlign='left'; x.fillText(r[0],W*.064+dx,y); x.fillText(r[2],W*.5+dx*.4,y); x.textAlign='right'; x.fillText(r[1],W*.936+dx*1.4,y); });
        if(T0>2950&&T0<8000&&Math.floor(T0/420)%2===0&&T0<3500){ x.fillStyle=MINT; x.fillRect(W*.064,H*.36,W*.028,fs*1.5); } }; }};

  P.tonnes={dur:7400,cls:'p-ton',in:'diag',bg:PUSH,fg:INK,ui:INK,ok:function(st){ return st.ton>=20000; },say:function(st){ return nf(Math.floor(st.ton/1000))+' tonnes soulevées'; },
    html:function(st){ var r=st.ton/390000; return '<canvas class="full"></canvas><div class="wr-c"><p class="m">'+T('Depuis le '+dl(st.det)+',',{d:200,s:40})+T('chaque série est notée.',{d:380,s:40})+'</p><div class="n" data-fit=".872" data-fw="900" data-txt="'+nf(Math.floor(st.ton/1000))+'" style="--w:700;margin-top:4cqh"><span class="odo">0</span></div><p class="xl" style="--w:700;margin-top:1.6cqh">'+T('tonnes.',{d:900})+'</p><div class="sp"></div>'
      +A('<p class="m">Une rame de TGV pèse environ '+nf(390)+NB+'tonnes.<br><b style="font-weight:800">'+(r>=.95?'Tu en as soulevé '+nf(r,1)+'.':'Tu en es à '+nf(r*100)+NB+'%.')+'</b></p>',3500)+(st.maxJ?A('<p class="k" style="margin-top:1.8cqh">Ta plus grosse journée : '+nf(st.maxJ.v/1000,1)+' tonnes, le '+dl(st.maxJ.d)+'.</p>',4300):'')+'</div>'; },
    run:function(el,st){ var c=canvas(el), x=c.x, W=c.W, H=c.H, o=el.querySelector('.odo'), v=Math.floor(st.ton/1000), h=Math.min(H*.125,W*.3), wl=h*2.15, y=H*.6, L=wl*9.6;
      function car(a,i){ x.fillStyle=INK; var lead=i===0, tail=i===9;
        if(lead||tail){ x.save(); x.translate(lead?a:a+wl,0); if(tail) x.scale(-1,1); x.beginPath(); x.moveTo(wl,y); x.lineTo(wl*.5,y); x.bezierCurveTo(wl*.26,y+h*.02,wl*.1,y+h*.42,wl*.01,y+h*.74); x.quadraticCurveTo(-wl*.01,y+h*.93,wl*.06,y+h*.93); x.lineTo(wl,y+h*.93); x.closePath(); x.fill();
          x.fillStyle=PUSH; x.beginPath(); x.moveTo(wl*.36,y+h*.16); x.lineTo(wl*.45,y+h*.16); x.lineTo(wl*.43,y+h*.38); x.lineTo(wl*.235,y+h*.38); x.closePath(); x.fill(); x.fillStyle=PAPER; x.beginPath(); x.arc(wl*.085,y+h*.72,h*.035,0,7); x.fill(); x.restore(); }
        else{ rr(x,a+2,y-h*.04,wl-4,h*.97,h*.07); x.fill(); x.fillStyle=PUSH; for(var r=0;r<2;r++) for(var j=0;j<7;j++){ rr(x,a+wl*(.075+j*.125),y+h*(.14+r*.38),wl*.09,h*.17,h*.03); x.fill(); } }
        x.fillStyle=INK; [.16,.24,.76,.84].forEach(function(f){ x.beginPath(); x.arc(a+wl*f,y+h*.96,h*.075,0,7); x.fill(); }); }
      return function(T0){ x.clearRect(0,0,W,H); o.textContent=nf(Math.round(v*eo(sg(T0,400,3000)))); o.style.fontWeight=Math.round(lp(300,900,io(sg(T0,400,2600))));
        var k=sg(T0,900,6900), X=W*1.05-(L+W*1.12)*k, j=Math.sin(T0/46)*.6; x.fillStyle=INK; x.fillRect(0,y+h*1.035,W,2.5);
        x.save(); x.translate(0,j); for(var i=0;i<10;i++){ var a=X+i*wl*.985; if(a<W+10&&a>-wl-10) car(a,i); } x.restore();
        x.fillStyle='rgba(5,7,12,.3)'; for(var q=0;q<7;q++){ var lx=((rnd(q)*W*2-T0*(.9+rnd(q+4)*.7))%(W*1.6)+W*1.6)%(W*1.6)-W*.3; x.fillRect(lx,y-h*(.2+.07*q),W*(.1+rnd(q+2)*.2),1.5); } }; }};

  P.echec={dur:7400,cls:'p-ech',in:'split',bg:'#0A0406',ok:function(st){ return st.fail>=20; },hit:[3300],say:function(st){ return 'Tu as échoué '+nf(st.fail)+' fois. C’était le but.'; },
    html:function(st){ return '<canvas class="full"></canvas><div class="wr-c neg"><p class="h" style="--w:700">'+T('Tu as échoué',{d:250})+'</p><div class="n" data-fit=".872" data-fw="800" data-txt="'+nf(st.fail)+'" style="margin-top:3cqh"><span class="odo">0</span></div><p class="h" style="--w:700;margin-top:2cqh">'+T('fois.',{d:900})+'</p></div>'
      +'<div class="msg-bg"></div><div class="wr-c posi" style="color:'+INK+';opacity:0"><div class="sp"></div><div style="--w:900"><p class="n wd" data-fit=".86" data-fw="900">C’était</p><p class="n wd" data-fit=".86" data-fw="900" style="margin-top:2.4cqh">le but.</p></div><div style="height:4cqh"></div>'
      +'<p class="m">'+nf(st.fail)+' séries poussées jusqu’à ce que le muscle dise non, sur '+nf(st.sets)+'.</p><div class="sp"></div></div>'; },
    run:function(el,st){ var c=canvas(el), x=c.x, W=c.W, H=c.H, o=el.querySelector('.odo'), bg=el.querySelector('.msg-bg'), neg=el.querySelector('.neg'), pos=el.querySelector('.posi'), root=el, N=Math.max(1,st.sets), cols=Math.round(Math.sqrt(N*W/(H*.42))*1.25), rows=Math.ceil(N/cols), gw=W*.872/cols, gh=(H*.4)/rows, y0=H*.54, R=[];
      // répartition stable : st.fail traits allumés parmi N
      var ord=[]; for(var i=0;i<N;i++) ord.push([rnd(i+1),i]); ord.sort(function(a,b){ return a[0]-b[0]; }); ord.slice(0,st.fail).forEach(function(e,j){ R[e[1]]=j; });
      return function(T0){ var f=eo(sg(T0,500,2700))*st.fail; o.textContent=nf(Math.round(f)); o.style.fontWeight=Math.round(lp(200,800,sg(T0,500,2500)));
        if(T0<3800){ x.clearRect(0,0,W,H); for(var i=0;i<N;i++){ var on=R[i]!=null&&R[i]<f; x.fillStyle=on?'#FF5A66':'rgba(242,245,250,.15)'; x.fillRect(W*.064+(i%cols)*gw,y0+Math.floor(i/cols)*gh,gw*.5,gh*.66); } }
        var k=io(sg(T0,3300,3800)); bg.style.clipPath=bg.style.webkitClipPath='circle('+(k*125)+'% at 50% 34%)'; neg.style.opacity=k>.5?0:1; pos.style.opacity=k>.35?1:0; pos.style.transform='scale('+lp(.86,1,eo(sg(T0,3400,4100)))+')'; root.style.setProperty('--wbg',k>=1?MINT:'#0A0406'); ui(k>.5?INK:'#fff'); }; }};

  P.top5={dur:6800,cls:'p-top',in:'side',bg:LEGS,fg:INK,ui:INK,ok:function(st){ return st.top.length===5; },say:function(st){ return 'Tes exercices les plus faits : '+st.top.map(function(t){ return t.l; }).join(', '); },
    html:function(st){ return '<div class="wr-c"><p class="h" style="--w:400">'+T('Tes habitués.',{d:200})+'</p><div class="sp"></div><div class="top">'+st.top.map(function(t,i){ return '<div class="r '+(i?'':'one')+'" style="--d:'+(i?700+(4-i)*480:2900)+'ms"><em>'+(i+1)+'</em><b>'+t.l+'</b><em>'+t.n+(i?'':' séances')+'</em></div>'; }).join('')+'</div><div class="sp"></div>'
      +A('<p class="k">Sur tes séances détaillées, depuis le '+dl(st.det)+'.</p>',3700)+'</div>'; }};

  P.duo={dur:6200,cls:'p-duo',in:'fade',bg:'#06060A',say:function(st,c){ return [c.date,c.texte,c.note].join('. '); },
    html:function(st,c){ return '<div class="o o1"></div><div class="o o2"></div><div class="wr-c"><p class="m">'+T(c.date||'',{d:400})+'</p><div class="sp"></div><p class="h" style="--w:600">'+T(c.texte||'',{d:2200,s:90})+'</p>'+A('<p class="m soft" style="margin-top:2.4cqh">'+esc(fill(c.note,st))+'</p>',3300)+'</div>'; }};

  var MT=4200, MM=1550; // durée du titre, puis de chaque message
  P.messages={dur:9000,cls:'p-msg',in:'cut',bg:'#07080B',time:function(c){ return MT+(c.messages||[]).length*MM+4800; },say:function(st,c){ return [c.titre,c.intro].concat((c.messages||[]).map(function(m){ return m.t; })).concat([c.fin&&c.fin.t]).join('. '); },
    html:function(st,c){ var f=c.fin||{}, q=function(m,i,n){ return '<div class="msg" data-m="'+i+'"><p class="k soft">'+esc(m.d)+'</p><p class="q" style="--w:'+Math.round(lp(400,150,i/Math.max(1,n-1)))+';font-weight:'+Math.round(lp(400,150,i/Math.max(1,n-1)))+';color:rgba(242,245,250,'+lp(1,.72,i/Math.max(1,n-1))+')">'+esc(m.t)+'</p></div>'; };
      return '<div class="au" style="--a1:rgba(70,80,120,.3);--a2:rgba(90,40,50,.28)"></div><div class="msg" data-m="t"><p class="xl" style="--w:400">'+T(c.titre||'',{d:150,s:260})+'</p>'+A('<p class="m soft">'+esc(c.intro||'')+'</p>',900)+'</div>'
      +(c.messages||[]).map(function(m,i,a){ return q(m,i,a.length); }).join('')+'<div class="msg-bg"></div><div class="msg end" data-m="f"><p class="k">'+esc(f.d||'')+'</p><p class="q" style="font-weight:900">'+T(f.t||'',{d:250,s:80,k:'gr'})+'</p></div>'; },
    run:function(el,st,c){ var M=[].slice.call(el.querySelectorAll('.msg')), n=(c.messages||[]).length, bg=el.querySelector('.msg-bg'), cur=null;
      return function(T0){ var i=T0<MT?0:Math.min(n+1,1+Math.floor((T0-MT)/MM)), end=MT+n*MM; if(cur!==i){ cur=i; M.forEach(function(m,j){ m.classList.toggle('on',j===i); }); buzz(8); }
        var e=T0-MT-(i-1)*MM; if(i>0&&i<=n) M[i].style.transform='translate3d(0,'+lp(26,-10,cl(e/MM))*(e<160?lp(2.4,1,e/160):1)+'px,0)';
        var k=io(sg(T0,end,end+520)); bg.style.clipPath=bg.style.webkitClipPath='circle('+(k*125)+'% at 50% 50%)'; el.style.setProperty('--wbg',k>=1?MINT:'#07080B'); ui(k>.6?INK:'#fff'); }; }};

  P.double={dur:8000,cls:'p-dbl',in:'cut',bg:INK,ok:function(st){ return st.lifts.length>=3; },time:function(c,st){ return dbT(st.lifts.length)+4300; },say:function(st){ return st.lifts.map(function(l){ return l.l+' : de '+kg(l.a)+' à '+kg(l.b)+' kilos'; }).join('. '); },
    html:function(st){ var n=st.dbl.length, L=st.lifts.slice().reverse(); return '<div class="wr-c rec" style="opacity:0"><p class="xl n pop" style="--w:900;font-size:min(47cqw,23cqh);letter-spacing:-.08em;margin-left:-.03em;--d:'+dbT(L.length)+'ms"><span class="mint">×</span>2</p><p class="m" style="margin-top:2.6cqh">'+(n?cap(mot(n))+(n>1?' charges au moins doublées':' charge au moins doublée')+' depuis le premier jour.':'Presque. Regarde d’où tu pars.')+'</p><div class="sp"></div><div class="rows">'
      +L.map(function(l,i){ return '<div class="a" style="--d:'+(dbT(L.length)+300+i*90)+'ms"><span>'+l.l+'</span><b><i>'+kg(l.a)+'</i>&#160;&#160;<span class="cc" style="--c:'+l.c+'">'+kg(l.b)+NB+'kg</span></b></div>'; }).join('')+'</div>'+A('<p class="k soft" style="margin-top:1.6cqh">Charges tenues sur au moins 8 répétitions.</p>',dbT(L.length)+1100)+'</div>'
      +st.lifts.map(function(l){ return '<div class="fl" style="--c:'+l.c+'"><div class="col"></div><div class="nm">'+l.l+'</div><div class="new">'+kg(l.b)+'</div><div class="old">parti de '+kg(l.a)+NB+'kg'+(l.u?' par main':'')+'</div></div>'; }).join(''); },
    run:function(el,st){ var F=[].slice.call(el.querySelectorAll('.fl')), rec=el.querySelector('.rec'), n=F.length, cur=-2;
      return function(T0){ var i=0; while(i<n&&T0>=dbT(i+1)) i++; var a=dbT(i), len=i<n?dbT(i+1)-a:1; if(cur!==i){ cur=i; F.forEach(function(f,j){ f.classList.toggle('on',j===i); }); rec.style.opacity=i>=n?1:0; ui(i>=n?'#fff':INK); buzz(12); }
        if(i<n){ var l=st.lifts[i], k=eo(cl((T0-a)/(len*.62))), y=lp(l.a/l.b,1,k); F[i].querySelector('.col').style.transform='scaleY('+(1-y*.8)+')'; var b=F[i].querySelector('.new'); b.textContent=kg(k>.98?l.b:Math.round(lp(l.a,l.b,k))); b.style.fontWeight=Math.round(lp(300,900,k)); } }; }};
  // Coupes de plus en plus serrées : 900 ms puis −70 ms par exo (plancher 480)
  function dbT(i){ var t=0; for(var j=0;j<i;j++) t+=Math.max(480,900-j*70); return t; }

  P.tractions={dur:6800,cls:'p-tra',in:'up',bg:PULL,fg:INK,ui:INK,ok:function(st){ return !!st.tr; },say:function(st){ return 'Assistance aux tractions : de '+kg(st.tr.a)+' à '+kg(st.tr.b)+' kilos'; },
    html:function(st){ var t=st.tr, n=12, r=''; for(var i=0;i<n;i++) r+='<s></s>'; return '<div class="bar-h"></div><div class="you"><i></i><i></i></div><div class="help" style="top:calc(var(--pt) + 52cqh + 31.6cqw)">'+r+'</div><div class="wr-c"><p class="m">'+T('L’aide de la machine',{d:200,s:40})+T('pour tes tractions :',{d:360,s:40})+'</p><div class="n" style="--w:800;font-size:min(41cqw,17cqh);margin-top:1.6cqh"><span class="odo">'+kg(t.a)+'</span><span style="font-size:.3em;letter-spacing:-.03em;font-weight:600">&#160;kg</span></div><div class="sp"></div>'
      +A('<p class="m" style="background:'+PULL+';padding-top:1cqh"><b style="font-weight:800">'+kg(t.a-t.b)+' kg d’aide en moins</b> entre le '+dl(t.da)+' et le '+dl(t.db)+'. Pendant que toi, tu pesais plus lourd.</p>',3700)+'</div>'; },
    run:function(el,st){ var t=st.tr, o=el.querySelector('.odo'), y=el.querySelector('.you'), s=[].slice.call(el.querySelectorAll('.help s')), h=el.querySelector('.help'), arms=[].slice.call(el.querySelectorAll('.you i')), n=s.length, keep=Math.max(1,Math.round(n*t.b/t.a)), arm=21+9.9*el.clientWidth/el.clientHeight;
      return function(T0){ var k=sg(T0,1000,3500), f=k*(n-keep); o.textContent=kg(Math.round(lp(t.a,t.b,k))); o.style.fontWeight=Math.round(lp(300,900,k));
        var up=io(sg(T0,1100,3900))*28.5+Math.sin(T0/500)*.35*sg(T0,3900,4200); y.style.transform='translate3d(0,'+(-up)+'cqh,0)'; h.style.transform='translate3d(0,'+(-up)+'cqh,0)'; arms.forEach(function(a){ a.style.transform='scaleY('+Math.max(.02,1-up/arm)+')'; });
        s.forEach(function(e,i){ var q=cl((f-(n-1-i))*1.1), d=n-1-i<n-keep?q:0; e.style.transform='translate3d('+(d*d*(i%2?70:-70))+'cqw,'+(d*d*34)+'cqh,0) rotate('+(d*(i%2?40:-40))+'deg)'; }); }; }};

  P.notes={dur:7200,cls:'p-not',in:'cut',bg:'#040508',ok:function(st){ return st.notes.length>=8; },say:function(st){ var g=st.notes.filter(function(n){ return n.n>=18; }).length; return g+' séances notées 18 ou plus'; },
    html:function(st){ var g=st.notes.filter(function(n){ return n.n>=18; }).length, av=st.notes.reduce(function(a,n){ return a+n.n; },0)/st.notes.length;
      return '<canvas class="full"></canvas><div class="wr-c"><p class="m">'+T('Tes séances, en égaliseur.',{d:150,s:60})+'</p><div class="sp"></div><div style="display:flex;align-items:flex-end;gap:4cqw"><span class="n pop cc" style="--w:900;--c:'+GOLD+';font-size:min(38cqw,19cqh);--d:3500ms">'+g+'</span>'+A('<p class="m" style="padding-bottom:.5cqh">séances à 18<br>ou plus sur 20</p>',3700)+'</div>'
      +A('<p class="k soft" style="margin-top:2.4cqh">'+st.notes.length+' séances notées, '+nf(av,1)+' de moyenne.</p>',4100)+'</div>'; },
    run:function(el,st){ var c=canvas(el), x=c.x, W=c.W, H=c.H, N=st.notes.length, g=W*.872/N, y0=H*.6, M=H*.4, seg=Math.max(4,M/30);
      return function(T0){ x.clearRect(0,0,W,H); for(var i=0;i<N;i++){ var n=st.notes[i], t=Math.pow(n.n/20,1.7), b=Math.exp(-((T0+i*9)%500)/210), wild=.12+.75*Math.abs(Math.sin(i*.55+T0/330)*Math.sin(i*.21-T0/470))*(.55+.45*b), set=eo(sg(T0,2300+i*16,3100+i*16)), v=lp(wild*cl(T0/400),t,set), k=Math.round(v*M/seg), gold=n.n>=18;
          for(var j=0;j<k;j++){ x.fillStyle=set>.5&&gold?GOLD:sigCol(j/30); x.globalAlpha=set>.5&&!gold?.5:1; x.fillRect(W*.064+i*g,y0-(j+1)*seg,Math.max(1.5,g*.66),seg*.68); } }
        x.globalAlpha=1; }; }};

  P.horloge={dur:7000,cls:'p-hor',in:'iris',bg:PAPER,fg:INK,ui:INK,ok:function(st){ return st.hrs.length>=8; },say:function(st){ return Math.floor(st.min/60)+' heures de séance'; },
    html:function(st){ var a=st.hrs.reduce(function(m,h){ return h.a<m.a?h:m; }), b=st.hrs.reduce(function(m,h){ return h.b>m.b?h:m; });
      return '<canvas class="full"></canvas><div class="wr-c"><p class="h" style="--w:800">'+T('Tes heures',{d:200})+T('de salle.',{d:340})+'</p><div class="sp"></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:5cqw">'
      +A('<p class="k">La plus matinale<br>commence à</p><p class="h" style="--w:300;margin-top:.8cqh;white-space:nowrap">'+hm(a.a)+'</p><p class="k">le '+dl(a.d)+'</p>',3600)+A('<p class="k">La plus tardive<br>finit à</p><p class="h" style="--w:900;margin-top:.8cqh;white-space:nowrap">'+hm(b.b)+'</p><p class="k">le '+dl(b.d)+'</p>',4000)+'</div></div>'; },
    run:function(el,st){ var c=canvas(el), x=c.x, W=c.W, H=c.H, R=Math.min(W*.375,H*.2), cx=W/2, cy=H*.485, A0=function(m){ return m/1440*Math.PI*2-Math.PI/2; };
      return function(T0){ x.clearRect(0,0,W,H); var now=io(sg(T0,500,3500))*1440; x.lineCap='butt';
        for(var i=0;i<24;i++){ var a=A0(i*60), q=i%6===0; x.strokeStyle=INK; x.globalAlpha=q?1:.35; x.lineWidth=q?2:1.2; x.beginPath(); x.moveTo(cx+Math.cos(a)*R*1.09,cy+Math.sin(a)*R*1.09); x.lineTo(cx+Math.cos(a)*R*(q?1.16:1.13),cy+Math.sin(a)*R*(q?1.16:1.13)); x.stroke(); }
        x.globalAlpha=1; x.fillStyle=INK; font(x,600,R*.1); x.textAlign='center'; x.textBaseline='middle'; [[0,'0 h'],[720,'12 h']].forEach(function(p){ var a=A0(p[0]); x.fillText(p[1].replace(' ',NB),cx+Math.cos(a)*R*1.27,cy+Math.sin(a)*R*1.25); });
        st.hrs.forEach(function(h,i){ if(now<=h.a) return; var r=R*(.58+.46*((i+.5)/st.hrs.length)); x.strokeStyle=TC[h.t]===MINT?BLUE:TC[h.t]; x.globalAlpha=.86; x.lineWidth=Math.max(1.6,R*.46/st.hrs.length*.9); x.beginPath(); x.arc(cx,cy,r,A0(h.a),A0(Math.min(h.b,now))); x.stroke(); });
        x.globalAlpha=1; if(now<1440){ x.strokeStyle=INK; x.lineWidth=3; x.beginPath(); x.moveTo(cx+Math.cos(A0(now))*R*.42,cy+Math.sin(A0(now))*R*.42); x.lineTo(cx+Math.cos(A0(now))*R*1.1,cy+Math.sin(A0(now))*R*1.1); x.stroke(); }
        var v=Math.round(st.min/60*eo(sg(T0,500,3600))); font(x,lp(200,900,sg(T0,500,3500)),R*.46); x.fillText(String(v),cx,cy-R*.03); font(x,600,R*.13); x.fillText('heures',cx,cy+R*.26); }; }};

  P.montee={dur:9200,cls:'p-mon',in:'diag',bg:INK,ok:function(st){ return st.bw.length>=4&&st.gain>0; },say:function(st){ return 'De '+kg(st.w0)+' à '+kg(st.w1)+' kilos'; },
    html:function(){ return '<div class="au"></div><canvas class="full"></canvas><div class="wr-c"><p class="m a" style="--d:200ms">La montée.</p><div class="n" style="margin-top:1.6cqh;font-size:min(34cqw,17cqh)"><span class="odo"></span><span style="font-size:.3em;font-weight:500;letter-spacing:-.03em">&#160;kg</span></div><p class="m soft when" style="margin-top:1.4cqh;min-height:1.3em"></p></div>'; },
    run:function(el,st){ var c=canvas(el), x=c.x, W=c.W, H=c.H, B=st.bw.map(function(b){ return {x:days(st.bw[0].d,b.d),y:b.v,d:b.d}; }), N=B[B.length-1].x, o=el.querySelector('.odo'), wh=el.querySelector('.when'), y0=H*.38, y1=H*.9, lo=st.w0-1, hi=Math.max.apply(null,B.map(function(b){return b.y;}))+1.2, said={};
      var at=function(t){ for(var i=1;i<B.length;i++) if(B[i].x>=t){ var a=B[i-1], b=B[i]; return lp(a.y,b.y,cl((t-a.x)/((b.x-a.x)||1))); } return B[B.length-1].y; };
      return function(T0){ x.clearRect(0,0,W,H); var p=sg(T0,500,6700), q=io(sg(T0,6800,7900)), t=N*(p<.5?2*p*p*.6+p*.4:1-(2*(1-p)*(1-p)*.6+(1-p)*.4)), v=at(t);
        var sp=lp(78,N,q), x0=lp(t-sp*.72,0,q), yc=lp(v-2.3,lo,q), yh=lp(6.2,hi-lo,q), X=function(d){ return lp(0,W*.064,q)+(d-x0)/sp*lp(W,W*.872,q); }, Y=function(k){ return y1-(k-yc)/yh*(y1-y0); };
        o.textContent=nf(v,1); o.style.fontWeight=Math.round(lp(120,900,cl((v-st.w0)/((hi-1.2)-st.w0)))); wh.textContent=T0>6900?'en '+mot(st.mois)+' mois.':dl(addD(st.bw[0].d,Math.round(t)));
        var lab=[]; x.textBaseline='alphabetic'; st.caps.forEach(function(k){ var y=Y(k.v), hit=days(st.bw[0].d,k.d), on=t>=hit; if(y<y0-60||y>H+20) return; x.strokeStyle=on?'rgba(113,255,180,.5)':'rgba(242,245,250,.2)'; x.setLineDash([3,6]); x.lineWidth=1.4; x.beginPath(); x.moveTo(0,y); x.lineTo(W,y); x.stroke(); x.setLineDash([]);
          lab.push([k,y,on]);
          var dt=T0-(said[k.v]||0); if(on&&!said[k.v]){ said[k.v]=T0; if(p<1) buzz(14); dt=0; } if(on&&dt<900&&p<1){ x.strokeStyle=MINT; x.globalAlpha=1-dt/900; x.lineWidth=3; x.beginPath(); x.arc(X(hit),y,eo(dt/900)*W*.3,0,7); x.stroke(); x.globalAlpha=1; } });
        x.beginPath(); var first=true, lx=X(0), ly=Y(B[0].y); B.forEach(function(b){ if(b.x>t) return; first?x.moveTo(X(b.x),Y(b.y)):x.lineTo(X(b.x),Y(b.y)); first=false; lx=X(b.x); ly=Y(b.y); }); if(t<N){ lx=X(t); ly=Y(v); x.lineTo(lx,ly); }
        var g=x.createLinearGradient(X(0),0,Math.max(X(0)+1,lx),0); g.addColorStop(0,BLUE); g.addColorStop(.6,CYAN); g.addColorStop(1,MINT); x.lineJoin=x.lineCap='round'; x.strokeStyle=g; x.globalAlpha=.22; x.lineWidth=lp(22,14,q); x.stroke(); x.globalAlpha=1; x.lineWidth=lp(6,4,q); x.stroke();
        x.lineTo(lx,H); x.lineTo(X(0),H); x.closePath(); var f=x.createLinearGradient(0,y0,0,H); f.addColorStop(0,'rgba(63,217,255,.24)'); f.addColorStop(1,'rgba(63,217,255,0)'); x.fillStyle=f; x.fill();
        x.textAlign='left'; lab.forEach(function(l){ var a=l[0].v+NB+'kg', b=l[2]?dl(l[0].d):'', z=W*.046, yy=l[1]-W*.02, wa, wb; font(x,500,W*.036); wb=b?x.measureText(b).width+W*.025:0; font(x,l[2]?800:400,z); wa=x.measureText(a).width;
          x.fillStyle='rgba(5,7,12,.72)'; rr(x,W*.044,yy-z,wa+wb+W*.04,z*1.32,6); x.fill(); x.fillStyle=l[2]?MINT:'rgba(242,245,250,.7)'; x.fillText(a,W*.064,yy); if(b){ font(x,500,W*.036); x.fillText(b,W*.064+wa+W*.025,yy); } });
        var b=1+.35*Math.exp(-(T0%500)/170); x.fillStyle='rgba(113,255,180,.28)'; x.beginPath(); x.arc(lx,ly,15*b,0,7); x.fill(); x.fillStyle='#fff'; x.beginPath(); x.arc(lx,ly,6.5,0,7); x.fill(); }; }};

  P.kilos={dur:9400,cls:'p-kil',in:'iris',bg:MINT,fg:INK,ui:INK,ok:P.montee.ok,say:function(st){ return 'Plus '+kg(st.gain)+' kilos'; },
    html:function(st,c){ var o=c.kilos||{}, i0=st.start.dev_incline; return '<div class="wr-c"><p class="m">'+T('Tu as pris',{d:200})+'</p><div class="sp" style="flex-grow:.5"></div><div class="n" data-fit=".872" data-fw="900" data-txt="+'+kg(st.gain)+'"><span class="odo">+'+kg(st.gain)+'</span></div><p class="xl" style="--w:900;margin-top:2cqh">'+T('kilos.',{d:1000})+'</p>'
      +(i0&&st.gain>i0?A('<p class="m" style="margin-top:3cqh">C’est plus que l’haltère avec lequel tu as commencé l’incliné.</p>',2000):'')+'<div class="sp"></div>'
      +A('<p class="m">Tu as vu les lettres ? <b style="font-weight:800">Depuis la première page, elles prennent de la masse avec toi.</b></p>',3700)+(o.note?A('<p class="m" style="margin-top:1.6cqh">'+esc(fill(o.note,st))+'</p>',5400):'')+'</div>'; },
    run:function(el,st){ var o=el.querySelector('.odo'); return function(T0){ var k=sg(T0,500,2500); o.textContent='+'+nf(st.gain*(k<1?io(k):1),Math.abs(st.gain-Math.round(st.gain))<.001&&k===1?0:1); var b=T0>2500?0:0; o.style.fontWeight=Math.round(lp(100,900,ob(sg(T0,500,2900))>1?1:io(sg(T0,500,2900)))); }; }};

  function finR(c){ return 900+((c.fin&&c.fin.lignes)||[1,2]).length*2300; } // instant de la bascule
  P.fin={dur:9900,time:function(c){ return finR(c)+4700; },cls:'p-fin',in:'cut',bg:'#020305',ui:'#fff',ok:function(st){ return st.n>=10; },say:function(st,c){ var f=c.fin||{}; return (f.lignes||[]).map(function(s){ return fill(s,st); }).concat([f.fin||'C’est toi qui l’as fait.']).join(' '); },
    html:function(st,c){ var f=c.fin||{}, L=(f.lignes||[(st.gain>0?'De {{depart}} à {{poids}} kilos.':'{{seances}} séances.'),'Une séance après l’autre.']).map(function(s){ return fill(s,st); }), at=500;
      return '<canvas class="full"></canvas><div class="wr-c fa1"><div class="sp"></div>'+L.map(function(s){ var h='<p class="h" style="--w:300;margin-bottom:3.4cqh">'+T(s,{d:at,s:80,k:'fa'})+'</p>'; at+=2100; return h; }).join('')+'<div class="sp"></div></div>'
      +'<div class="msg-bg" style="background:linear-gradient(150deg,#71FFB4,#3FD9FF 55%,#5B7CFF)"></div><div class="wr-c fa2" style="color:'+INK+';opacity:0"><div class="sp"></div><div class="big">'+(f.fin||'C’est toi.').split(' ').map(function(w){ return '<p class="n wd" data-fit=".872" data-fw="900" data-max="30">'+esc(w)+'</p>'; }).join('<div style="height:2cqh"></div>')+'</div><div class="sp"></div>'+(f.note?A('<p class="m">'+esc(fill(f.note,st))+'</p>',finR(c)+1500):'')+'</div>'; },
    run:function(el,st,ct){ var R=finR(ct), c=canvas(el), x=c.x, W=c.W, H=c.H, bg=el.querySelector('.msg-bg'), a=el.querySelector('.fa1'), b=el.querySelector('.fa2'), w=[].slice.call(el.querySelectorAll('.fa2 .n')), S=st.logs, n=S.length;
      return function(T0){ var t=sg(T0,0,R-100), k=io(sg(T0,R,R+600)); if(T0<R+800){ x.clearRect(0,0,W,H); S.forEach(function(s,i){ var an=i*2.399963+T0/(2600+i*6), r=lp(W*(.75+.5*rnd(i)),W*.04+Math.sqrt(i/n)*W*.5,io(t))*(1-Math.pow(sg(T0,R-500,R+50),3)); x.fillStyle=TC[s.t]; x.globalAlpha=.14+.2*t+.6*sg(T0,R-500,R); x.beginPath(); x.arc(W/2+Math.cos(an)*r,H*.5+Math.sin(an)*r,W*.0085*(1+.5*Math.exp(-((T0+i*20)%1000)/200)),0,7); x.fill(); }); x.globalAlpha=1; }
        bg.style.clipPath=bg.style.webkitClipPath='circle('+(k*125)+'% at 50% 50%)'; el.style.setProperty('--wbg',k>=1?CYAN:'#020305'); a.style.opacity=1-sg(T0,R-500,R); b.style.opacity=k>.4?1:0; w.forEach(function(e,i){ var q=sg(T0,R+150+i*260,R+1100+i*260); e.style.fontWeight=Math.round(lp(100,900,io(q))); e.style.transform='translate3d(0,'+((1-eo(q))*9)+'cqh,0)'; }); ui(k>.6?INK:'#fff'); }; }};

  P.affiche={dur:1e9,cls:'p-aff',in:'up',bg:'#020305',last:true,ok:function(){ return true; },say:function(){ return 'Ton affiche. Partager ou revoir.'; },
    html:function(){ return '<div class="au" style="--a1:rgba(113,255,180,.26);--a2:rgba(91,124,255,.46)"></div><div class="wr-c"><div class="post"></div><div class="btns a" style="--d:700ms"><button type="button" data-a="again">Revoir</button><button type="button" class="p" data-a="share">Partager</button></div></div>'; },
    run:function(el,st){ var cv=poster(st); el.querySelector('.post').appendChild(cv); S.file=null; try{ cv.toBlob(function(b){ S.file=b; },'image/png'); }catch(e){ console.warn('[MASSUP] affiche :',e); } return function(){}; }};

  // ── Affiche 1080 × 1920 ──
  function poster(st){
    var W=1080,H=1920,c=document.createElement('canvas'); c.width=W; c.height=H; var x=c.getContext('2d'), M=72;
    x.fillStyle=INK; x.fillRect(0,0,W,H); [[220,420,900,'rgba(46,98,220,.62)'],[980,1180,860,'rgba(24,150,190,.42)'],[120,1780,720,'rgba(113,255,180,.2)']].forEach(function(b){ var g=x.createRadialGradient(b[0],b[1],0,b[0],b[1],b[2]); g.addColorStop(0,b[3]); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle=g; x.fillRect(0,0,W,H); });
    var tx=function(s,a,y,w,z,col,al){ font(x,w,z); x.textAlign=al||'left'; x.fillStyle=col||PAPER; x.fillText(s,a,y); };
    var fit=function(s,w,mx,max){ var z=max||900; font(x,w,z); z=Math.min(z,z*mx/x.measureText(s).width); return z; };
    x.textBaseline='alphabetic'; x.fillStyle=PAPER; x.font='italic 800 58px WrS, sans-serif'; x.textAlign='left'; x.fillText('MASSUP',M,M+62); tx(String(YEAR),W-M,M+60,300,58,PAPER,'right');
    var g=x.createLinearGradient(M,300,W-M,760); g.addColorStop(0,MINT); g.addColorStop(.55,CYAN); g.addColorStop(1,BLUE);
    var big=st.gain>0?'+'+kg(st.gain):String(st.n), z=fit(big,900,W-2*M,470), y=300+z*.73; font(x,900,z); x.textAlign='left'; x.fillStyle=g; x.fillText(big,M-z*.03,y);
    tx(st.gain>0?'kilos en '+mot(st.mois)+' mois':'séances',M,y+150,600,74); y+=206;
    if(st.bw.length>3){ var B=st.bw.map(function(b){ return [days(st.bw[0].d,b.d),b.v]; }), N=B[B.length-1][0]||1, lo=Math.min.apply(null,B.map(function(b){return b[1];})), hi=Math.max.apply(null,B.map(function(b){return b[1];})), y0=y+40, h=330, X=function(d){ return M+d/N*(W-2*M); }, Y=function(v){ return y0+h-(v-lo)/((hi-lo)||1)*h; };
      x.beginPath(); B.forEach(function(b,i){ i?x.lineTo(X(b[0]),Y(b[1])):x.moveTo(X(b[0]),Y(b[1])); }); x.lineJoin=x.lineCap='round'; x.strokeStyle=g; x.lineWidth=12; x.stroke(); x.lineTo(W-M,y0+h+60); x.lineTo(M,y0+h+60); x.closePath(); var f=x.createLinearGradient(0,y0,0,y0+h+60); f.addColorStop(0,'rgba(63,217,255,.26)'); f.addColorStop(1,'rgba(63,217,255,0)'); x.fillStyle=f; x.fill();
      x.fillStyle='#fff'; x.beginPath(); x.arc(X(N),Y(B[B.length-1][1]),17,0,7); x.fill(); tx(kg(st.w0)+NB+'kg',M,y0+h+56,400,38,'rgba(242,245,250,.8)'); tx(kg(st.w1)+NB+'kg',W-M,y0+h+56,800,38,PAPER,'right'); y=y0+h+130; }
    var L=st.lifts.slice().reverse().slice(0,4), K=[[nf(st.n),'séances']]; if(st.ton>1e4) K.push([nf(Math.floor(st.ton/1000)),'tonnes']); if(st.fail) K.push([nf(st.fail),'échecs utiles']);
    var yl=H-M-L.length*76, cw=(W-2*M)/K.length; y=Math.max(y,yl-290); K.forEach(function(k,i){ tx(k[0],M+i*cw,y+110,900,112); tx(k[1],M+i*cw+4,y+164,500,38,'rgba(242,245,250,.8)'); });
    L.forEach(function(l,i){ var q=yl+i*76; x.fillStyle='rgba(242,245,250,.2)'; x.fillRect(M,q,W-2*M,2); tx(l.l,M,q+52,500,40); tx(kg(l.b)+NB+'kg',W-M,q+52,800,40,l.c,'right'); var w2; font(x,800,40); w2=x.measureText(kg(l.b)+NB+'kg').width; tx(kg(l.a),W-M-w2-34,q+52,300,40,'rgba(242,245,250,.8)','right'); });
    return c;
  }
  function share(){
    var b=S&&S.file; if(!b) return; var name='massup-'+YEAR+'.png', f=null; try{ f=new File([b],name,{type:'image/png'}); }catch(e){}
    if(f&&navigator.canShare&&navigator.canShare({files:[f]})){ navigator.share({files:[f]}).catch(function(e){ if(e&&e.name!=='AbortError') dl1(b,name); }); return; }
    dl1(b,name);
  }
  function dl1(b,name){ var a=document.createElement('a'), u=URL.createObjectURL(b); a.href=u; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); },4000); }

  // ══════════ ORDRE ══════════
  var ORDRE=['ouverture','premier','seances','pas','tonnes','echec','top5','double','tractions','notes','horloge','montee','kilos','fin','affiche'];
  // Contenu privé : {departs, exclure, ordre:[id…], premier:{note}, pas:{titre,note}, kilos:{note}, fin:{…}, textes:{id:{type,…}}}
  function build(st,c){
    var tx=c.textes||{}, L=[]; (c.ordre&&c.ordre.length?c.ordre:ORDRE).forEach(function(id){
      var t=tx[id], p=t?P[t.type]:P[id]; if(!p||(!t&&!p.ok&&ORDRE.indexOf(id)<0)) return;
      if(!t&&p.ok&&!p.ok(st)) return; var cc=t||c; L.push({id:id,p:p,c:cc,dur:p.time?p.time(cc,st):p.dur}); });
    return L;
  }

  // ══════════ MOTEUR ══════════
  var S=null; // état du lecteur ouvert
  function ui(col){ if(S&&S.ui!==col){ S.ui=col; S.f.style.setProperty('--ui',col); } }
  function buzz(n){ try{ if(S&&!S.paused&&navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive)) navigator.vibrate(n); }catch(e){} }
  function fitAll(el){ var W=el.clientWidth, H=el.clientHeight, m=document.createElement('canvas').getContext('2d');
    el.querySelectorAll('[data-fit]').forEach(function(n){ var s=n.getAttribute('data-txt')||n.textContent, w=n.getAttribute('data-fw')||'800', mx=(Number(n.getAttribute('data-max'))||40)/100*H; m.font=w+' 200px WrT, sans-serif'; var cs=getComputedStyle(n), r=m.measureText(s).width/200+(parseFloat(cs.letterSpacing)/parseFloat(cs.fontSize)||0)*Math.max(0,s.length-1); n.style.fontSize=Math.min(mx,W*Number(n.getAttribute('data-fit'))/r).toFixed(1)+'px'; }); }
  function show(i,back){
    if(!S) return; i=Math.max(0,Math.min(S.L.length-1,i)); var e=S.L[i], p=e.p, old=S.el;
    var el=document.createElement('section'); el.className='wr-p '+(p.cls||'')+' '+(i===0&&!old?'in-cut':back?'in-back':'in-'+(p.in||'cut')); if(p.bg) el.style.setProperty('--wbg',p.bg); if(p.fg) el.style.setProperty('--wfg',p.fg);
    el.innerHTML=p.html(S.st,e.c); S.stage.appendChild(el); S.i=i; S.el=el; S.T=0; S.say.textContent=p.say?p.say(S.st,e.c):'';
    S.stage.setAttribute('aria-hidden',p.last?'false':'true'); fitAll(el); S.hits=(p.hit||[]).slice(); S.ui=null; if(old&&!back&&p.in!=='cut'&&!rm()) setTimeout(function(){ if(S&&S.el===el&&S.ui==null) ui(p.ui||'#fff'); },260); else ui(p.ui||'#fff');
    S.tick=null; try{ S.tick=p.run?p.run(el,S.st,e.c):null; if(S.tick) S.tick(rm()?1e8:0); }catch(err){ console.warn('[MASSUP] page '+e.id+' :',err); S.tick=null; }
    S.bars.forEach(function(b,j){ b.style.transform='scaleX('+(j<i?1:0)+')'; });
    if(old) setTimeout(function(){ if(old.parentNode) old.remove(); },p.in==='fade'?950:760);
    if(!S.prev) ls(K_POS,p.last||i===0?null:String(i)); if(p.last&&!S.prev) ls(K_SEEN,'1');
  }
  function go(n){ if(!S) return; if(n>0&&S.i>=S.L.length-1) return; if(n<0&&S.i===0){ show(0,true); return; } setPaused(false); show(S.i+n,n<0); }
  function setPaused(v){ if(S&&S.paused!==v){ S.paused=v; S.root.classList.toggle('paused',v); } }
  function loop(now){ if(!S) return; var dt=Math.min(64,now-(S.now||now)); S.now=now; S.raf=requestAnimationFrame(loop); if(S.paused) return;
    var e=S.L[S.i]; S.T+=dt; while(S.hits.length&&S.T>=S.hits[0]){ S.hits.shift(); buzz(14); }
    if(S.tick&&!rm()) try{ S.tick(S.T); }catch(err){ console.warn('[MASSUP] page '+e.id+' :',err); S.tick=null; }
    if(e.p.last){ S.bars[S.i].style.transform='scaleX(1)'; return; }
    S.bars[S.i].style.transform='scaleX('+cl(S.T/e.dur)+')'; if(S.T>=e.dur) show(S.i+1); }

  function play(o){
    if(S) return; var c=o.content||{}, st=stats(o.db,c), L=build(st,c); if(!L.length) return;
    var r=document.createElement('div'); r.className='wr'; r.tabIndex=-1; r.setAttribute('role','dialog'); r.setAttribute('aria-modal','true'); r.setAttribute('aria-label','Ton année '+YEAR);
    r.innerHTML='<div class="wr-f"><div class="wr-stage"></div><div class="wr-ui"><div class="wr-bars">'+L.map(function(){ return '<i><b></b></i>'; }).join('')+'</div><div class="wr-top"><span class="wm">MASSUP</span><button type="button" class="wr-x" aria-label="Fermer"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 3l14 14M17 3L3 17"/></svg></button></div></div><div class="wr-say" aria-live="polite"></div></div>';
    S={root:r,f:r.firstChild,stage:r.querySelector('.wr-stage'),say:r.querySelector('.wr-say'),bars:[].slice.call(r.querySelectorAll('.wr-bars b')),L:L,st:st,i:0,T:0,hits:[],paused:false,prev:!!o.preview,focus:document.activeElement,ov:document.body.style.overflow};
    document.body.appendChild(r); document.body.style.overflow='hidden'; gestures(r); document.addEventListener('keydown',keys,true); document.addEventListener('visibilitychange',vis); try{ r.focus({preventScroll:true}); }catch(e){}
    var at=0; if(o.page){ at=Math.max(0,L.findIndex(function(e){ return e.id===o.page; })); } else if(!o.preview){ at=parseInt(ls(K_POS),10)||0; if(at>=L.length-1) at=0; }
    var me=S, start=function(){ if(S!==me||S.el) return; show(at); if(o.t!=null) seek(o.t); else S.raf=requestAnimationFrame(loop); };
    var F=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('100 40px WrT','2026'),document.fonts.load('900 40px WrT','2026'),document.fonts.load('italic 800 40px WrS','MASSUP')]):Promise.resolve();
    F.then(start,start); setTimeout(start,1500);
  }
  function seek(t){ setPaused(true); S.T=t; S.bars[S.i].style.transform='scaleX('+cl(t/S.L[S.i].dur)+')';
    if(S.tick) S.tick(t); try{ S.root.getAnimations({subtree:true}).forEach(function(a){ a.pause(); a.currentTime=t; }); }catch(e){} }
  function close(){ if(!S) return; var s=S; S=null; cancelAnimationFrame(s.raf); document.removeEventListener('keydown',keys,true); document.removeEventListener('visibilitychange',vis); document.body.style.overflow=s.ov; s.root.classList.remove('paused'); s.root.classList.add('closing'); setTimeout(function(){ s.root.remove(); },rm()?0:330); try{ if(s.focus&&s.focus.focus) s.focus.focus({preventScroll:true}); }catch(e){} if(!s.prev) refresh(); }
  function vis(){ if(S&&document.visibilityState==='hidden') setPaused(true); else if(S) setPaused(false); }
  function keys(e){ if(!S) return; var k=e.key; if(k==='Escape'){ close(); } else if(k==='ArrowRight') go(1); else if(k==='ArrowLeft') go(-1); else if(k===' '&&!(e.target.closest&&e.target.closest('button'))) setPaused(!S.paused); else return; e.preventDefault(); e.stopPropagation(); }
  function gestures(r){
    var d=null, hold=null;
    r.addEventListener('contextmenu',function(e){ e.preventDefault(); });
    r.addEventListener('click',function(e){ var b=e.target.closest('button'); if(!b||!S) return; if(b.classList.contains('wr-x')) close(); else if(b.getAttribute('data-a')==='again'){ ls(K_POS,null); setPaused(false); show(0); } else if(b.getAttribute('data-a')==='share') share(); });
    r.addEventListener('pointerdown',function(e){ if(!S||d||e.target.closest('button')||(e.button!=null&&e.button>0)) return; d={id:e.pointerId,x:e.clientX,y:e.clientY,t:Date.now(),dy:0}; try{ r.setPointerCapture(e.pointerId); }catch(_){}
      setPaused(true); hold=setTimeout(function(){ r.classList.add('held'); },260); });
    r.addEventListener('pointermove',function(e){ if(!S||!d||e.pointerId!==d.id) return; d.dy=e.clientY-d.y; var k=Math.max(0,d.dy-12); if(k>0){ S.f.style.setProperty('--dy',(k*.8)+'px'); S.f.style.setProperty('--ds',String(1-Math.min(.1,k/2600))); S.f.style.setProperty('--dr',Math.min(36,k/4)+'px'); } });
    var up=function(e){ clearTimeout(hold); r.classList.remove('held'); if(!S||!d||e.pointerId!==d.id) return; var q=d, dx=e.clientX-q.x, dy=e.clientY-q.y, long=Date.now()-q.t>260; d=null;
      if(e.type!=='pointercancel'&&dy>110&&dy>Math.abs(dx)) return close();
      ['--dy','--ds','--dr'].forEach(function(p){ S.f.style.removeProperty(p); }); setPaused(false);
      if(e.type==='pointercancel'||long||Math.abs(dy)>24) return; if(Math.abs(dx)>40) return go(dx<0?1:-1); if(Math.abs(dx)>14) return;
      var b=S.f.getBoundingClientRect(); go(q.x-b.left<b.width*.32?-1:1); };
    r.addEventListener('pointerup',up); r.addEventListener('pointercancel',up);
  }

  // ══════════ CONTENU PRIVÉ ══════════
  var C=null, asked=false, loading=null;
  function content(){ if(C) return C; try{ C=JSON.parse(ls(K_C)||'null'); }catch(e){ C=null; } return C||{}; }
  function load(){ // une lecture par lancement, jamais avant l'ouverture
    if(loading) return loading; if(phase()==='off'||typeof sbClient==='undefined'||!sbClient) return Promise.resolve();
    asked=true; loading=Promise.resolve(sbClient.from('wrapped_content').select('content').eq('year',YEAR).maybeSingle()).then(function(r){ if(r&&!r.error&&r.data&&r.data.content){ C=r.data.content; ls(K_C,JSON.stringify(C)); } else loading=null; },function(){ loading=null; });
    return loading; }

  // ══════════ ACCÈS ══════════
  function phase(d){ var t=iso(d||new Date()); return t<OPEN?'off':t<=TOP_END?'bilan':'progression'; }
  function cardHtml(){ var pos=parseInt(ls(K_POS),10)>0, seen=ls(K_SEEN)==='1';
    return '<button type="button" class="wr-card" onclick="WRAPPED.open()" aria-label="Ton année '+YEAR+'"><span class="in"><span style="min-width:0"><span class="y" aria-hidden="true">'+String(YEAR).split('').map(function(n,i){ return '<i style="--i:'+i+'">'+n+'</i>'; }).join('')+'</span><span class="l1">'+(pos?'Reprends où tu en étais.':seen?'Ton année, quand tu veux.':'Ton année est prête.')+'</span><span class="l2">Deux minutes et demie, rien que pour toi.</span></span><span class="go"><svg viewBox="0 0 16 16" fill="#05070C"><path d="M2 1.4v13.2c0 .8.9 1.3 1.6.9l11-6.6c.7-.4.7-1.4 0-1.8l-11-6.6C2.9.1 2 .6 2 1.4z"/></svg></span></span></button>'; }
  function bilan(){ return phase()==='bilan'?cardHtml():''; } // appelé par BILAN.render
  function progression(){ var v=document.getElementById('view-progression'); if(!v) return; var old=v.querySelector(':scope>.wr-card'); if(old) old.remove(); if(phase()==='progression') v.insertAdjacentHTML('afterbegin',cardHtml()); }
  // App affichée ET base chargée : avant ça, aucun rendu du Bilan (il peut enregistrer, donc jamais sur une base encore vide)
  function ready(){ var a=document.getElementById('main-app'); return !!(a&&a.style.display!=='none'&&typeof DB!=='undefined'&&(DB.logs||[]).length>=10); }
  function refresh(){ if(phase()==='off') return; progression(); if(!ready()) return; var v=document.getElementById('view-sante'); if(v&&v.classList.contains('active')) try{ BILAN.render(); }catch(e){ console.warn('[MASSUP] bilan :',e); } }
  function open(){ if(phase()==='off'||S) return; var go1=function(){ if(!S) play({db:DB,content:content()}); }; ls(K_AUTO,'1');
    if(content().ordre||!load()) return go1(); var done=false, f=function(){ if(!done){ done=true; go1(); } }; load().then(f,f); setTimeout(f,2500); }
  function pending(){ return iso(new Date())===OPEN&&ls(K_AUTO)!=='1'; } // les feuilles automatiques du Bilan attendent leur tour
  // Ouverture d'office : une fois, le 1er janvier, quand l'app est prête et qu'aucune séance n'est en cours
  var polling=false;
  function busy(){ var q=function(id){ var e=document.getElementById(id); return !!(e&&e.classList.contains('open')); }; return q('asOverlay')||q('spOverlay')||(typeof SPORT!=='undefined'&&SPORT.active&&SPORT.active()); }
  function auto(){ if(polling||iso(new Date())!==OPEN||ls(K_AUTO)==='1') return; polling=true; var n=0, txt=false; load().then(function(){ txt=true; },function(){ txt=true; });
    var it=setInterval(function(){ n++;
      if(ls(K_AUTO)==='1'||n>240){ clearInterval(it); polling=false; return; } if(document.visibilityState==='hidden'||!ready()||busy()||n<3||(!txt&&n<10)) return; clearInterval(it); polling=false; open(); },500); }
  var timer=null, was='off';
  function check(){ var p=phase(); if(p==='off'){ clearTimeout(timer); var ms=D(OPEN).setHours(0,0,1,0)-Date.now(); if(ms>0&&ms<864e5*2) timer=setTimeout(check,ms); return; } // app laissée ouverte à minuit
    load().then(function(){}); if(p!==was){ was=p; refresh(); } auto(); }
  if(typeof document!=='undefined'&&document.addEventListener){ if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',check); else check(); document.addEventListener('visibilitychange',function(){ if(document.visibilityState==='visible') check(); }); }

  return {open:open,bilan:bilan,pending:pending,preview:function(db,o){ o=o||{}; if(S){ S.root.remove(); cancelAnimationFrame(S.raf); S=null; } play({db:db,content:o.content||{},page:o.page,t:o.t,preview:true}); return build(stats(db,o.content||{}),o.content||{}).map(function(e){ return [e.id,e.dur]; }); },
    close:close,_stats:stats,_phase:phase,_state:function(){ return S; }};
})();
