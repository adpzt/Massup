/* ═══ MASSUP · DA « Courant » — comportements (étape 2, 16/12/2026) ═══
   N'agit QUE si <html> porte da-courant (Réglages › Design › Courant, iPhone en mode sombre) :
   1. icônes fines à la place des emoji, à la couleur de leur thème (Bilan et ses écrans) ;
   2. petites animations à l'arrivée sur une page (chiffres qui montent, barres qui poussent, courbe qui se dessine).
   Chargé après app-*.js (il enveloppe switchView et BILAN.go). Aucune donnée touchée. */
(function(){
  'use strict';
  function on(){ return document.documentElement.classList.contains('da-courant'); }
  var RM=false; try{ RM=matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  // ── 1. Icônes ──
  var P={
    pill:'<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
    scale:'<rect x="3" y="4" width="18" height="16" rx="5"/><path d="M8.5 11a3.5 3.5 0 0 1 7 0"/><path d="m12 11 1.6-2"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    battery:'<rect x="2" y="7" width="17" height="10" rx="2.5"/><path d="M22 11v2M6 10.5v3M9.5 10.5v3"/>',
    chart:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    bars:'<path d="M5 20V11M12 20V5M19 20v-6"/>',
    run:'<circle cx="14.5" cy="4.5" r="1.8"/><path d="m8 21 3-6 3 2v5"/><path d="M6 11.5 9 8l4 1 2 3 3 1"/><path d="m11 15-1.5-5"/>',
    cup:'<path d="M6 3h12l-1.5 17a1.5 1.5 0 0 1-1.5 1.4H9a1.5 1.5 0 0 1-1.5-1.4Z"/><path d="M6.4 8h11.2"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    food:'<path d="M5 3v6a2.5 2.5 0 0 0 5 0V3M7.5 3v18"/><path d="M18 21V3c-2.2 1.2-3.5 3.8-3.5 7 0 2.4 1.2 3.8 3.5 4"/>',
    ruler:'<rect x="2.5" y="8" width="19" height="8" rx="2"/><path d="M7 8v3M11 8v4M15 8v3M19 8v3"/>',
    shield:'<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6Z"/>',
    pin:'<path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11Z"/><circle cx="12" cy="10" r="2"/>',
    camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.5"/>',
    moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    repeat:'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    heart:'<path d="M12 20.5 4.6 13.3A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 7.4 6.7Z"/><path d="M3.5 12h4l1.5-2.5 2.5 5 1.5-2.5h7.5"/>',
    dumb:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    steps:'<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0Z"/>',
    flame:'<path d="M12 3c1.2 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.3 1.1-3.9 2.3-5 .2 2 1.2 3.2 2.4 3.2 0-3.2-1-5.6.8-8.7Z"/>',
    trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5.5h3V7a3 3 0 0 1-3 3M7 5.5H4V7a3 3 0 0 0 3 3"/>',
    cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    milk:'<path d="M8 2h8M9 2v4l-2 3v13h10V9l-2-3V2"/><path d="M7 13h10"/>',
    leaf:'<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15Z"/><path d="M5 19l8-8"/>',
    drop:'<path d="M12 3s6 6.4 6 11a6 6 0 0 1-12 0c0-4.6 6-11 6-11Z"/>',
    pot:'<path d="M3 10h18"/><path d="M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7"/><path d="M8.5 6.5c0-1 1-1.5 1-3M12 6.5c0-1 1-1.5 1-3M15.5 6.5c0-1 1-1.5 1-3"/>',
    snow:'<path d="M12 2v20M4.9 6l14.2 12M19.1 6 4.9 18"/>',
    flower:'<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5C10 6 10 3 12 2c2 1 2 4 0 7.5M14.5 12c3.5-2 6.5-2 7.5 0-1 2-4 2-7.5 0M12 14.5c2 3.5 2 6.5 0 7.5-2-1-2-4 0-7.5M9.5 12C6 14 3 14 2 12c1-2 4-2 7.5 0"/>',
    zap:'<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
    bed:'<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
    check:'<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
    pencil:'<path d="M4 20h4L19 9l-4-4L4 16Z"/>',
    timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>',
    link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    note:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    glove:'<path d="M8 21v-5l-3-4V7a1.5 1.5 0 0 1 3 0v3V4.5a1.5 1.5 0 0 1 3 0V10V3.5a1.5 1.5 0 0 1 3 0V10V5.5a1.5 1.5 0 0 1 3 0V14l-2 3v4"/>',
    medal:'<circle cx="12" cy="15" r="6"/><path d="M8.5 2 12 9l3.5-7"/>',
    sparkle:'<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    stairs:'<path d="M3 20h5v-5h5v-5h5V5h3"/>',
    face:'<circle cx="12" cy="12" r="9"/><path d="M9 10h.01M15 10h.01M8.5 14.5a4.5 4.5 0 0 0 7 0"/>',
    lotion:'<path d="M8 10h8a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 8 10Z"/><path d="M10 10V7h4v3M12 7V4h3.5"/>',
    dropper:'<path d="m12 9-8.4 8.4a2 2 0 0 0-.6 1.4v1.4L2 21.5l.5.5L4 21h1.2a2 2 0 0 0 1.4-.6L15 12"/><path d="m18 9 .4.4a2 2 0 1 1-3 3l-3.8-3.8a2 2 0 1 1 3-3l.4.4 3.4-3.4a2 2 0 1 1 3 3Z"/>',
    brush:'<path d="M3 13.5h18a1.5 1.5 0 0 1 0 3H3Z"/><path d="M4 13.5V8.5M6.5 13.5V8.5M9 13.5V8.5M11.5 13.5V8.5M4 8.5h7.5"/>'
  };
  var C={cyan:'#3FD9FF',mint:'#71FFB4',blue:'#4D9DFF',lime:'#D7F25A',yel:'#FFC94D',ora:'#FF9F5A',gray:'#A3AAB8',vio:'#9B8CFF',red:'#FF7B72',grn:'#3FD68A',gold:'#E8B23A',pink:'#FF8CC8',ice:'#7FD3FF',wht:'#E8EAF0'};
  var MAP={
    '💊':['pill',C.cyan],'⚖':['scale',C.cyan],'🎯':['target',C.mint],'🔋':['battery',C.mint],'📊':['bars',C.blue],
    '🏃':['run',C.lime],'🥤':['cup',C.mint],'☀':['sun',C.yel],'🍽':['food',C.ora],'📏':['ruler',C.gray],'🛡':['shield',C.gray],
    '📌':['pin',C.gray],'📸':['camera',C.gray],'🌙':['moon',C.vio],'🔁':['repeat',C.gray],'🫀':['heart',C.red],'💪':['dumb',C.blue],
    '👟':['steps',C.grn],'🔥':['flame',C.ora],'😴':['bed',C.vio],'🏋':['dumb',C.blue],'🏆':['trophy',C.gold],'📅':['cal',C.vio],
    '🗓':['cal',C.vio],'🗑':['trash',C.red],'🥛':['milk',C.wht],'🥝':['leaf','#8BDB5A'],'🦴':['drop',C.pink],'🍲':['pot',C.ora],
    '❄':['snow',C.ice],'🌸':['flower',C.pink],'📈':['chart',C.mint],'⚡':['zap',C.cyan],'🛏':['bed',C.vio],'✅':['check',C.mint],
    '📝':['note',C.gray],'⏱':['timer',C.gray],'🔗':['link',C.gray],'📋':['note',C.gray],'🔎':['search',C.gray],'👁':['eye',C.gray],
    '🔒':['lock',C.gray],'🧤':['glove',C.gray],'🥇':['medal',C.gold],'✨':['sparkle',C.yel],'🪜':['stairs',C.grn],'🍳':['pot',C.ora],
    '📜':['note',C.gray],'✏':['pencil',C.gray],'🧖':['face',C.pink],'🧴':['lotion',C.pink],'🪥':['brush',C.ice],'🫒':['dropper',C.yel]
  };
  var KEYS,RE;
  function build(){ KEYS=Object.keys(MAP).sort(function(a,b){ return b.length-a.length; });
    RE=new RegExp('('+KEYS.map(function(k){ return k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'); }).join('|')+')️?','g'); }
  build();
  var ROOTS=['#bilanPage','#blScreen','.bl-layer','.st-overlay-adrien','#inOverlay'];
  // Extensions (16/12) : chaque zone ajoute ses conteneurs et ses emoji sans toucher à ce fichier.
  // dacAddRoots('#view-seances') · dacAddIcons({'🥊':['glove','#FF8452']},{glove:'<path …/>'})
  window.dacAddRoots=function(sel){ if(ROOTS.indexOf(sel)<0) ROOTS.push(sel); if(window.dacIcons) dacIcons(); };
  window.dacAddIcons=function(map,paths){ var k; for(k in (paths||{})) P[k]=paths[k]; for(k in (map||{})) MAP[k]=map[k];
    var sp=document.getElementById('dacSprite'); if(sp) sp.remove(); build(); if(window.dacIcons) dacIcons(); };
  function sprite(){
    if(document.getElementById('dacSprite')) return;
    var w=document.createElement('div');
    w.innerHTML='<svg id="dacSprite" width="0" height="0" style="position:absolute" aria-hidden="true">'+Object.keys(P).map(function(k){ return '<symbol id="dai-'+k+'" viewBox="0 0 24 24">'+P[k]+'</symbol>'; }).join('')+'</svg>';
    document.body.appendChild(w.firstChild);
  }
  function ico(k){ var m=MAP[k]; return '<svg class="dai" style="--dc:'+m[1]+'" aria-hidden="true"><use href="#dai-'+m[0]+'"/></svg>'; }
  function swap(root){
    var tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){
      if(!n.nodeValue||!RE.test(n.nodeValue)){ RE.lastIndex=0; return NodeFilter.FILTER_REJECT; } RE.lastIndex=0;
      var p=n.parentNode; if(!p||p.closest('input,textarea,select,option,script,style,svg,[contenteditable],.dac-keep')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT; }});
    var list=[],n; while((n=tw.nextNode())) list.push(n);
    list.forEach(function(t){
      var txt=t.nodeValue, p=t.parentNode, alone=txt.replace(RE,'').trim()==='' && p.childNodes.length===1;
      var span=document.createElement('span'); span.className='dai-w';
      span.innerHTML=txt.replace(/[&<>]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]; }).replace(RE,function(m,k){ return ico(k); });
      // un emoji seul dans son élément : l'élément devient une « puce » teintée (voir courant.css)
      if(alone){ var k=(txt.match(RE)||[''])[0].replace('️',''); if(MAP[k]){ p.classList.add('dai-host'); p.style.setProperty('--dc',MAP[k][1]); } }
      p.replaceChild(span,t);
    });
  }
  var queued=false;
  // Un écran plein (LiveUp, détail, note…) recouvre l'app : le fond et les animations du dessous s'arrêtent
  var COVER='.as-overlay,.bl-overlay', seen=[];
  function cover(){
    var c=false; [].forEach.call(document.querySelectorAll(COVER),function(o){
      if(seen.indexOf(o)<0){ seen.push(o); try{ new MutationObserver(cover).observe(o,{attributes:true,attributeFilter:['class','style']}); }catch(e){} }
      if(o.isConnected&&o.getClientRects().length) c=true; });
    seen=seen.filter(function(o){ return o.isConnected; });
    document.documentElement.classList.toggle('dac-cover',c&&on());
  }
  function run(){ queued=false; try{ cover(); }catch(e){} if(!on()) return; sprite(); try{ meshes(); }catch(e){ console.warn('dac mesh',e); } document.querySelectorAll(ROOTS.join(',')).forEach(swap); }
  window.dacIcons=function(){ if(!queued){ queued=true; requestAnimationFrame(run); } };

  // ── 1 bis. Aurore animée (16/12, la même que la maquette validée) : <… data-dmesh="push|pull|legs|oth|maison|run|mix|sig|walk|gold">
  // Cinq taches de couleur qui dérivent, dessinées en 64 × 40 puis agrandies : 30 images/s, arrêtée hors écran.
  var PAL={
    pull:['#040812','#3D8BFF','#2BC8F5','#4D5BFF','#7A9CFF','#1F4FD8'], push:['#0D0705','#FF7A3D','#FF4F5E','#FFB03D','#C2410C','#FF6A9A'],
    legs:['#0A0512','#B85CFF','#7A3DFF','#FF5EC8','#5B3DF0','#E08CFF'], oth:['#08090C','#8A93A5','#5B6273','#A3AAB8','#3E4452','#C8CED8'],
    maison:['#07061A','#9B8CFF','#5B7CFF','#7A6CF0','#B4A8FF','#4D3FD8'], sig:['#05070E','#2FE39B','#1EC8F5','#3D63FF','#12B5A8','#1E9BF0'],
    gold:['#0D0A04','#FFD36B','#E8A23A','#FF9F3D','#FFE9A0','#C27A12'], run:['#070A03','#D7F25A','#8BDB5A','#3FD68A','#B8E03D','#5BBF3A'],
    mix:['#0B0903','#FFC247','#D7F25A','#FF9A3D','#8BDB5A','#E0A82E'],
    walk:['#03090C','#3FD9FF','#2FE3C0','#1E9BF0','#5BE0FF','#12B5A8']};
  function rgba(h,a){ var n=parseInt(h.slice(1),16); return 'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+a+')'; }
  function mesh(el,ix){
    var k=el.getAttribute('data-dmesh'), p=PAL[k]||PAL.sig, r=el.getBoundingClientRect(), seed=k.length+ix*3, t=12+((seed*7)%40);
    if(r.width<4||r.height<4) return; // pas encore affiché : au prochain passage
    el.setAttribute('data-dm-on','1');
    var W=Math.max(48,Math.round(r.width/3)), H=Math.max(32,Math.round(r.height/3));
    var bl=p.slice(1).map(function(col,i){ return {col:col,r:.55+((i*37+seed)%7)/14,ax:.35+((i*13)%5)/12,ay:.3+((i*29)%5)/12,fx:.11+i*.031,fy:.083+i*.027,ph:i*1.7+seed,cx:((i*.23)+.1)%1,cy:((i*.41)+.2)%1}; });
    [[0,2,4],[1,3]].forEach(function(set,n){
      var c=document.createElement('canvas'), x=c.getContext&&c.getContext('2d'); if(!x) return;
      c.width=W; c.height=H; c.className='dac-cv dac-cv'+(n+1); c.setAttribute('aria-hidden','true'); c.style.animationDelay='-'+((seed*3.7+n*9)%30).toFixed(1)+'s';
      if(!n){ x.fillStyle=p[0]; x.fillRect(0,0,W,H); }
      x.globalCompositeOperation='lighter';
      set.forEach(function(q){ var b=bl[q]; if(!b) return; var R=b.r*W*.82*(.85+.15*Math.sin(t*.2+q)), sy=H/W/.625;
        x.save(); x.translate((b.cx+Math.sin(t*b.fx+b.ph)*b.ax)*W,(b.cy+Math.cos(t*b.fy+b.ph*.7)*b.ay)*H); x.scale(1,Math.max(.6,Math.min(1.6,sy)));
        var g=x.createRadialGradient(0,0,0,0,0,R); g.addColorStop(0,rgba(b.col,.66)); g.addColorStop(.5,rgba(b.col,.2)); g.addColorStop(1,rgba(b.col,0)); x.fillStyle=g; x.fillRect(-2*W,-4*H,4*W,8*H); x.restore(); });
      el.insertBefore(c,el.firstChild&&n?el.firstChild.nextSibling:el.firstChild);
    });
  }
  function meshes(){ [].forEach.call(document.querySelectorAll('[data-dmesh]:not([data-dm-on])'),mesh); }

  // ── 2. Animations d'arrivée (une fois par navigation, pas à chaque toucher) ──
  function countUp(el){
    var txt=el.textContent, num=parseFloat(txt.replace(/[\s  ]/g,'').replace(',','.'));
    if(!isFinite(num)) return;
    var dec=(txt.split(',')[1]||'').replace(/\D/g,'').length, from=num*0.86, t0=performance.now();
    var fmt=function(v){ return v.toLocaleString('fr-FR',{minimumFractionDigits:dec,maximumFractionDigits:dec}); };
    (function step(now){ var k=Math.min(1,(now-t0)/800), e=1-Math.pow(1-k,3);
      el.textContent=k<1?fmt(from+(num-from)*e):txt; if(k<1) requestAnimationFrame(step); })(t0);
  }
  window.dacEnter=function(root){
    if(!on()||RM||!root) return;
    root.classList.remove('dac-enter'); void root.offsetWidth; root.classList.add('dac-enter');
    root.querySelectorAll('.bl-chart__line').forEach(function(p){ p.setAttribute('pathLength','1'); });
    root.querySelectorAll('.bl-hero-txt').forEach(countUp);
    clearTimeout(root._dacT); root._dacT=setTimeout(function(){ root.classList.remove('dac-enter'); },1400);
  };
  function wrap(){
    if(typeof window.switchView==='function'&&!window.switchView._dac){
      var sv=window.switchView;
      window.switchView=function(name){ var r=sv.apply(this,arguments); try{ if(name==='sante') dacEnter(document.getElementById('bilanPage')); dacIcons(); }catch(e){ console.warn('dacEnter',e); } return r; };
      window.switchView._dac=true;
    }
    if(typeof BILAN!=='undefined'&&BILAN.render&&!BILAN.render._dac){
      var rr=BILAN.render, first=true;
      BILAN.render=function(){ var r=rr.apply(this,arguments); try{ dacIcons(); var bp=document.getElementById('bilanPage');
        if(first&&bp&&bp.children.length){ first=false; dacEnter(bp); } }catch(e){ console.warn('dacEnter',e); } return r; };
      BILAN.render._dac=true;
    }
    if(typeof BILAN!=='undefined'&&BILAN.go&&!BILAN.go._dac){
      var g=BILAN.go;
      BILAN.go=function(){ var r=g.apply(this,arguments); try{ dacEnter(document.getElementById('blScreen')); dacIcons(); }catch(e){ console.warn('dacEnter',e); } return r; };
      BILAN.go._dac=true;
    }
  }
  function start(){
    wrap();
    try{ new MutationObserver(function(){ if(on()) dacIcons(); }).observe(document.body,{childList:true,subtree:true}); }catch(e){ console.warn('dacIcons observer',e); }
    dacIcons();
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
