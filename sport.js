"use strict";
/* ═══ « Un autre sport ? » (12/10/2026, demande Adrien) — MASSUP uniquement ═══
   Remplace la séance manuelle du LiveUp. Deux chemins :
   · COURSE (80 % de l'écran) : échauffement guidé → « Bon courage » (chrono, à faire / à éviter)
     → « J'ai fini » → stats Strava (distance, temps, D+, FC, cadence, kcal, effort, douleur).
   · AUTRES SPORTS (foot, escalade, boxe, natation, autre) : durée + intensité.
   Stockage : un log normal de DB.logs — sessions ['autre:Course'] (ou 'autre:<Sport>'), `sport`
   ('course', 'foot'…), `run` {km, sec, dplus, hr, hrMax, cad, kcal, effort, pain, warmup} pour la
   course, `effort` pour les autres. Une course ne compte JAMAIS comme séance de gym (logWeight = 0)
   et remplit toute seule l'objectif hebdo « Courir » (runWeekAuto). Calendrier : jaune électrique.
   La course en cours survit à la fermeture de l'app (localStorage massup_sport). */
var SPORT=(function(){
  var KEY='massup_sport';
  var OTHERS=[
    {id:'foot',name:'Football',ico:'&#x26BD;'},
    {id:'escalade',name:'Escalade',ico:'&#x1F9D7;'},
    {id:'boxe',name:'Boxe',ico:'&#x1F94A;'},
    {id:'natation',name:'Natation',ico:'&#x1F3CA;'},
    {id:'velo',name:'Vélo',ico:'&#x1F6B4;'},
    {id:'autre',name:'Autre',ico:'&#x1F938;'}
  ];
  // Échauffement course (~8 min) : du plus doux au plus dynamique. Genou fragile → fentes dans l'axe.
  var WARMUP=[
    {name:'Marche rapide puis trot tr&#xE8;s lent',dose:'3 min',sec:180,cue:'Le c&#x153;ur monte doucement. Tu dois pouvoir parler sans effort.'},
    {name:'Chevilles et hanches',dose:'30 s chaque sens',sec:60,cue:'Cercles de cheville pied pos&#xE9; sur la pointe, puis grands cercles de hanche, genou lev&#xE9;.'},
    {name:'Balancements de jambe avant / arri&#xE8;re',dose:'10 par jambe',cue:'Une main contre un mur ou un poteau, la jambe balance librement, sans forcer l\'amplitude.'},
    {name:'Balancements de jambe sur le c&#xF4;t&#xE9;',dose:'10 par jambe',cue:'Face au mur, la jambe passe devant toi de gauche &#xE0; droite. Ouvre les hanches.'},
    {name:'Mont&#xE9;es de genoux',dose:'2 &#xD7; 20 s',sec:40,cue:'Sur place ou en avan&#xE7;ant doucement, appuis l&#xE9;gers sur l\'avant du pied.'},
    {name:'Talons-fesses',dose:'2 &#xD7; 20 s',sec:40,cue:'Rel&#xE2;ch&#xE9;, rapide, le talon vient chercher la fesse.'},
    {name:'Fentes march&#xE9;es',dose:'8 par jambe',cue:'Le genou avant reste dans l\'axe du pied, jamais vers l\'int&#xE9;rieur. Pas trop profond : c\'est un &#xE9;veil, pas une s&#xE9;ance de jambes.'},
    {name:'3 acc&#xE9;l&#xE9;rations progressives',dose:'15-20 s chacune',cue:'Tu pars en trottinant et tu acc&#xE9;l&#xE8;res jusqu\'&#xE0; ~80 %, puis retour en marchant. Lance Strava juste apr&#xE8;s.'}
  ];
  var DO=[
    'Allure FACILE : tu dois pouvoir parler en phrases. Si tu ne peux plus, ralentis, m&#xEA;me si &#xE7;a te para&#xEE;t lent.',
    'Foul&#xE9;e courte et l&#xE9;g&#xE8;re, le pied se pose sous toi (pas loin devant), cadence vive.',
    'Regarde loin devant, &#xE9;paules rel&#xE2;ch&#xE9;es, bras &#xE0; 90&#xB0; qui balancent d\'avant en arri&#xE8;re.',
    'Bois si tu cours plus de 45 min ou s\'il fait chaud.'
  ];
  var DONT=[
    'Partir trop vite les 2 premiers km : c\'est le pi&#xE8;ge n&#xB0;1.',
    'Allonger la foul&#xE9;e en attaquant du talon devant toi : &#xE7;a charge le genou.',
    'Continuer sur une douleur de genou qui augmente : tu marches, tu rentres, tu le notes.',
    'Ajouter plus de 1 km &#xE0; ta plus longue sortie r&#xE9;cente.'
  ];
  var EFFORT=['Facile','Moyen','Dur','Tr&#xE8;s dur'];
  var PAINS=[{id:'',name:'Aucune'},{id:'genou',name:'Genou'},{id:'cheville',name:'Cheville'},{id:'tibia',name:'Tibia'},{id:'autre',name:'Autre'}];
  var S=null, _tick=null;

  // ── utilitaires ──
  function esc(t){ return String(t==null?'':t).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function num(v){ var n=parseFloat(String(v==null?'':v).replace(',','.')); return isNaN(n)?null:n; }
  function nowTime(){ var d=getNow(); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
  function fmtDur(sec){
    sec=Math.max(0,Math.round(sec||0));
    var h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60;
    return (h?h+'h'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0');
  }
  function fmtPace(sec,km){ if(!sec||!km) return null; var p=Math.round(sec/km); return Math.floor(p/60)+'&#x2032;'+String(p%60).padStart(2,'0')+'&#x2033;/km'; }
  function fmtSpeed(sec,km){ if(!sec||!km) return null; return String(Math.round(km/(sec/3600)*10)/10).replace('.',',')+' km/h'; }
  function fmtKm(km){ return String(Math.round(km*100)/100).replace('.',','); }
  function save(){ try{ if(S&&!S.logId&&(S.step==='warm'||S.step==='run'||S.step==='done')) localStorage.setItem(KEY,JSON.stringify(S)); else localStorage.removeItem(KEY); }catch(e){} }
  function load(){ try{ var raw=localStorage.getItem(KEY); return raw?JSON.parse(raw):null; }catch(e){ return null; } }
  function clear(){ try{ localStorage.removeItem(KEY); }catch(e){} }
  // Distance conseillée : la plus longue des 3 dernières sorties + 0,5 km (5 km au départ, 10 km max)
  function targetKm(){
    var runs=(DB.logs||[]).filter(function(l){ return l.sport==='course'&&l.run&&l.run.km; })
      .sort(function(a,b){ return b.date.localeCompare(a.date); }).slice(0,3);
    if(!runs.length) return 5;
    var best=Math.max.apply(null,runs.map(function(l){ return l.run.km; }));
    return Math.min(10,Math.max(5,Math.round((best+0.5)*2)/2));
  }

  // ── ouverture / fermeture ──
  function overlay(){ return document.getElementById('spOverlay'); }
  function show(){
    var ov=overlay(); if(!ov) return;
    ov.classList.add('open');
    document.body.style.overflow='hidden';
    render();
  }
  function open(){
    var cur=load();
    S=cur||{step:'pick'};
    show();
  }
  function resume(){ var cur=load(); if(!cur){ open(); return; } S=cur; show(); }
  function active(){ var cur=load(); return !!(cur&&(cur.step==='warm'||cur.step==='run'||cur.step==='done')); }
  // ✕ : réduit sans rien perdre pendant une course ; ferme sinon
  function close(){
    stopTick();
    var ov=overlay(); if(ov) ov.classList.remove('open');
    document.body.style.overflow='';
    save();
    if(!active()) S=null;
    try{ renderWeeklyRecapWidget(); }catch(e){}
  }
  function abandon(){
    if(!confirm('Abandonner cette course ? Rien ne sera enregistré.')) return;
    S={step:'pick'}; clear(); render();
    try{ renderWeeklyRecapWidget(); }catch(e){}
  }

  // ── navigation ──
  function startRun(){ S={step:'warm',sport:'course',warmIdx:0,startTs:null,warmTs:Date.now(),target:targetKm()}; save(); render(); }
  // (19/10) Course : dehors (sortie guidée ci-dessous) ou à la salle (panneau cardio du LiveUp, cardio.js)
  function runWhere(){ S={step:'where'}; render(); }
  function gym(type){ S=null; close(); if(typeof asStartCardio==='function') asStartCardio(type); }
  function warmGoto(i){ if(!S) return; S.warmIdx=Math.max(0,Math.min(WARMUP.length-1,i)); S.stepEnd=null; save(); render(); }
  function warmNext(){
    if(S.warmIdx<WARMUP.length-1){ warmGoto(S.warmIdx+1); return; }
    go(true);
  }
  function go(warmed){ S.step='run'; S.startTs=Date.now(); S.warmup=!!warmed; S.stepEnd=null; save(); render(); }
  function stepTimer(){ var w=WARMUP[S.warmIdx]; if(!w||!w.sec) return; S.stepEnd=Date.now()+w.sec*1000; save(); render(); }
  function finish(){
    var sec=S.startTs?Math.round((Date.now()-S.startTs)/1000):0;
    S.step='done';
    S.form={date:todayStr(),time:S.startTs?timeOf(S.startTs):nowTime(),km:'',min:sec>=60?String(Math.floor(sec/60)):'',s:sec>=60?String(sec%60).padStart(2,'0'):'',
      dplus:'',hr:'',hrMax:'',cad:'',kcal:'',effort:null,pain:'',comment:''};
    save(); render();
  }
  function timeOf(ts){ var d=new Date(ts); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
  function pickOther(id){
    var o=OTHERS.find(function(x){ return x.id===id; }); if(!o) return;
    S={step:'other',sport:id,form:{date:todayStr(),time:nowTime(),name:id==='autre'?'':o.name,dur:'',effort:null,comment:''}};
    render();
  }
  function back(){
    if(!S) return;
    if(S.step==='where'){ S={step:'pick'}; render(); return; }
    if(S.step==='other'||(S.step==='warm'&&!S.logId)){ if(S.step==='warm'&&!confirm('Annuler cette course ?')) return; S={step:'pick'}; clear(); render(); return; }
    if(S.step==='run'){ S.step='warm'; save(); render(); }
  }

  // ── formulaires ──
  function field(k,v){ if(!S||!S.form) return; S.form[k]=v; if(S.step==='done') { save(); refreshCalc(); } }
  function setEffort(i){ S.form.effort=i; if(S.step==='done') save(); render(); }
  function setPain(id){ S.form.pain=id; save(); render(); }
  function readForm(){
    var root=overlay(); if(!root||!S||!S.form) return;
    root.querySelectorAll('[data-f]').forEach(function(el){ S.form[el.getAttribute('data-f')]=el.value; });
  }
  function calcHtml(){
    var f=S.form, km=num(f.km), sec=(num(f.min)||0)*60+(num(f.s)||0);
    var pace=fmtPace(sec,km), spd=fmtSpeed(sec,km);
    return pace?'<span>Allure<b>'+pace+'</b></span><span>Vitesse<b>'+spd+'</b></span>':'Distance et temps suffisent.';
  }
  function refreshCalc(){ var el=document.getElementById('spCalc'); if(el) el.innerHTML=calcHtml(); }
  function saveRun(){
    readForm();
    var f=S.form, km=num(f.km), sec=Math.round((num(f.min)||0)*60+(num(f.s)||0));
    if(!km||km<=0){ showToast('&#x26A0; Indique la distance (km)'); return; }
    if(!sec){ showToast('&#x26A0; Indique le temps de course'); return; }
    if(!f.date){ showToast('&#x26A0; Choisis une date'); return; }
    var run={km:Math.round(km*100)/100,sec:sec,dplus:num(f.dplus),hr:num(f.hr),hrMax:num(f.hrMax),cad:num(f.cad),kcal:num(f.kcal),
      effort:f.effort,pain:f.pain||'',warmup:S.logId?!!(S.prevRun&&S.prevRun.warmup):!!S.warmup};
    persist({sessions:['autre:Course'],sport:'course',run:run,duration_min:Math.max(1,Math.round(sec/60)),cardio:true},f);
    showToast('&#x1F3C3; Course enregistr&#xE9;e &#x2014; '+fmtKm(run.km)+' km en '+fmtDur(sec));
  }
  function saveOther(){
    readForm();
    var f=S.form, dur=num(f.dur), name=String(f.name||'').trim();
    if(!name){ showToast('&#x26A0; Quel sport ?'); return; }
    if(!dur||dur<=0){ showToast('&#x26A0; Indique la dur&#xE9;e (min)'); return; }
    if(!f.date){ showToast('&#x26A0; Choisis une date'); return; }
    persist({sessions:['autre:'+name],sport:S.sport,effort:f.effort,duration_min:Math.round(dur)},f);
    showToast('&#x2705; '+esc(name)+' enregistr&#xE9; &#x2014; '+Math.round(dur)+' min');
  }
  function persist(data,f){
    var id=S.logId||Date.now();
    if(S.logId) DB.logs=DB.logs.filter(function(l){ return String(l.id)!==String(S.logId); });
    var entry={id:id,date:f.date,time:f.time||'',sessions:data.sessions,comment:String(f.comment||'').trim(),feeling:null,energy:null,duration_min:data.duration_min,sport:data.sport};
    if(data.run) entry.run=data.run;
    if(data.effort!=null) entry.effort=data.effort;
    if(data.cardio) entry.cardio=true;
    DB.logs.push(entry);
    DB.logs.sort(function(a,b){ return b.date.localeCompare(a.date)||((b.time||'').localeCompare(a.time||'')); });
    saveDB();
    S=null; clear(); stopTick();
    var ov=overlay(); if(ov) ov.classList.remove('open');
    document.body.style.overflow='';
    try{ renderHisto(); }catch(e){}
    try{ renderBilanWeekNut(); }catch(e){}
    try{ renderWeeklyRecapWidget(); }catch(e){}
    try{ renderBilanNotes(); }catch(e){}
  }
  // Modifier depuis le calendrier : même formulaire, même id (pas de doublon, pas de tombstone)
  function edit(id){
    var l=(DB.logs||[]).find(function(x){ return String(x.id)===String(id); }); if(!l) return;
    if(l.sport==='course'){
      var r=l.run||{};
      var str=function(v){ return v==null?'':String(v).replace('.',','); };
      S={step:'done',sport:'course',logId:l.id,prevRun:r,form:{date:l.date,time:l.time||'',km:str(r.km),min:String(Math.floor((r.sec||0)/60)),s:String((r.sec||0)%60),
        dplus:str(r.dplus),hr:str(r.hr),hrMax:str(r.hrMax),cad:str(r.cad),kcal:str(r.kcal),effort:r.effort!=null?r.effort:null,pain:r.pain||'',comment:l.comment||''}};
    } else {
      var nm=((l.sessions||[]).find(function(x){ return x.indexOf('autre:')===0; })||'autre:').slice(6);
      S={step:'other',sport:l.sport,logId:l.id,form:{date:l.date,time:l.time||'',name:nm,dur:l.duration_min?String(l.duration_min):'',effort:l.effort!=null?l.effort:null,comment:l.comment||''}};
    }
    show();
  }

  // ── chrono (échauffement + course) ──
  function stopTick(){ if(_tick){ clearInterval(_tick); _tick=null; } }
  function ensureTick(){
    stopTick();
    _tick=setInterval(function(){
      var ov=overlay();
      if(!S||!ov||!ov.classList.contains('open')){ stopTick(); return; }
      var el=document.getElementById('spClock');
      if(S.step==='run'&&el) el.textContent=fmtDur((Date.now()-S.startTs)/1000);
      if(S.step==='warm'&&S.stepEnd&&el){
        var left=Math.max(0,Math.ceil((S.stepEnd-Date.now())/1000));
        el.textContent=fmtDur(left);
        if(!left){ S.stepEnd=null; save(); try{ if(navigator.vibrate) navigator.vibrate(200); }catch(e){} render(); }
      }
    },500);
  }

  // ── rendu ──
  // ── DA « Courant » (16/12) : mêmes étapes, mêmes actions et mêmes id (spClock, spCalc, data-f) — rendu seul (briques dac* d'app-4) ──
  var DAC_SP={foot:'ball',escalade:'mount',boxe:'boxe',natation:'swim',velo:'bike',autre:'dots'};
  function hdrC(title,sub){ return '<div class="as-hdr dac-hdr"><div class="as-hdr-left"><button class="as-exit dac-ib" onclick="SPORT.close()" title="R&#xE9;duire" aria-label="R&#xE9;duire">'+dacI('shrink')+'</button></div>'
    +'<div class="as-hdr-mid"><div class="as-hdr-title">'+title+'</div>'+(sub?'<div class="as-hdr-sub">'+sub+'</div>':'')+'</div><div class="as-hdr-right"></div></div>'; }
  function ctaC(t,js,small){ return '<button class="dac-cta" onclick="'+js+'"><span class="dac-cta-t">'+t+'</span>'+(small?'<small>'+small+'</small>':'')+'</button>'; }
  function sqC(js,ic,lbl){ return '<button class="dac-sq" onclick="'+js+'" aria-label="'+lbl+'">'+dacI(ic)+'</button>'; }
  function txC(t,js){ return '<button class="dac-sq txt" onclick="'+js+'">'+t+'</button>'; }
  function inC(k,label,unit,mode,ph){
    return '<label class="dac-fi"><span>'+label+'</span><span class="v"><input data-f="'+k+'" type="text" inputmode="'+(mode||'decimal')+'" value="'+esc(S.form[k])+'" placeholder="'+(ph||'&#x2014;')+'" oninput="SPORT.field(\''+k+'\',this.value)"/>'+(unit?'<em>'+unit+'</em>':'')+'</span></label>'; }
  function whenC(){ return '<div class="dac-form two"><label class="dac-fi"><span>Date</span><span class="v"><input data-f="date" type="date" value="'+esc(S.form.date)+'" onchange="SPORT.field(\'date\',this.value)"/></span></label>'
    +'<label class="dac-fi"><span>Heure</span><span class="v"><input data-f="time" type="time" value="'+esc(S.form.time)+'" onchange="SPORT.field(\'time\',this.value)"/></span></label></div>'; }
  function effC(t){ return dacQ(t)+'<div class="dac-ops four">'+EFFORT.map(function(e,i){ return '<button type="button" class="dac-op ef'+i+(S.form.effort===i?' on':'')+'" aria-pressed="'+(S.form.effort===i)+'" onclick="SPORT.setEffort('+i+')">'+e+'</button>'; }).join('')+'</div>'; }
  function comC(){ return dacQ('Commentaire','<span>facultatif</span>')+'<textarea class="dac-in" data-f="comment" rows="2" oninput="SPORT.field(\'comment\',this.value)">'+esc(S.form.comment)+'</textarea>'; }
  function renderC(){
    var h='', foot='', w;
    if(S.step==='pick'){
      h=hdrC('Autre sport','')+'<div class="as-scroll dac-fit dac-sp"><button class="dac-sp-run dac-rise" onclick="SPORT.runWhere()"><span class="ic">'+dacI('run')+'</span><b>Course</b><span>vise ~'+fmtKm(targetKm())+'&#x202F;km, allure facile</span></button><div class="dac-sp-g">';
      OTHERS.forEach(function(o,i){ h+='<button class="dac-rise" style="animation-delay:'+(60+i*35)+'ms" onclick="SPORT.pickOther(\''+o.id+'\')">'+dacI(DAC_SP[o.id]||'dots')+'<span>'+esc(o.name)+'</span></button>'; });
      h+='</div></div>'; foot=txC('Annuler','SPORT.close()');
    } else if(S.step==='where'){
      h=hdrC('Course','')+'<div class="as-scroll dac-fit dac-sp">'
        +'<button class="dac-sp-run dac-rise" onclick="SPORT.startRun()"><span class="ic">'+dacI('tree')+'</span><b>Dehors</b><span>&#xE9;chauffement guid&#xE9;, puis ~'+fmtKm(targetKm())+'&#x202F;km facile</span></button>'
        +'<button class="dac-sp-run gym dac-rise" style="animation-delay:70ms" onclick="SPORT.gym(\'course\')"><span class="ic">'+dacI('dumb')+'</span><b>&#xC0; la salle</b><span>tapis, escalier, v&#xE9;lo, rameur, elliptique</span></button></div>';
      foot=sqC('SPORT.back()','back','Retour');
    } else if(S.step==='warm'){
      w=WARMUP[S.warmIdx];
      h=hdrC('&#xC9;chauffement',(S.warmIdx+1)+' sur '+WARMUP.length)+'<div class="as-scroll dac-fit dac-sp-w"><div class="dac-sd">'+WARMUP.map(function(_,i){ return '<i class="'+(i<S.warmIdx?'d':i===S.warmIdx?'c':'')+'"></i>'; }).join('')+'</div>'
        +'<div class="dac-name dac-rise">'+w.name+'</div><div class="ds">'+w.dose+'</div>'
        +(S.stepEnd?'<div class="ck" id="spClock">'+fmtDur((S.stepEnd-Date.now())/1000)+'</div>':w.sec?'<button class="dac-chrono" onclick="SPORT.stepTimer()">'+dacI('timer')+'Chrono '+fmtDur(w.sec)+'</button>':'')
        +'<p>'+w.cue+'</p></div>';
      foot=(S.warmIdx>0?sqC('SPORT.warmGoto('+(S.warmIdx-1)+')','back','&#xC9;tape pr&#xE9;c&#xE9;dente'):sqC('SPORT.back()','back','Retour'))
        +ctaC(S.warmIdx<WARMUP.length-1?'Suivant':'Je pars courir','SPORT.warmNext()')+sqC('SPORT.go(false)','skip','Passer l&#x2019;&#xE9;chauffement');
    } else if(S.step==='run'){
      h=hdrC('Course en cours','')+'<div class="as-scroll dac-sp-r"><div class="ck big" id="spClock">'+fmtDur((Date.now()-S.startTs)/1000)+'</div><div class="dac-sub">vise ~'+fmtKm(S.target||targetKm())+'&#x202F;km, allure facile</div>'
        +'<div class="dac-sec-h"><b>&#xC0; faire</b></div><div class="as-intro-list">'+DO.map(function(t){ return '<div class="as-do big">'+t+'</div>'; }).join('')+'</div>'
        +'<div class="dac-sec-h"><b>&#xC0; &#xE9;viter</b></div><div class="as-intro-list">'+DONT.map(function(t){ return '<div class="as-dont big">'+t+'</div>'; }).join('')+'</div></div>';
      foot=sqC('SPORT.back()','back','Retour')+ctaC('J&#x2019;ai fini','SPORT.finish()')+sqC('SPORT.abandon()','x','Abandonner la course');
    } else if(S.step==='done'){
      h=hdrC(S.logId?'Modifier la course':'Ta course','')+'<div class="as-scroll dac-end">'+whenC()
        +'<div class="dac-form two">'+inC('km','Distance','km','decimal','5,2')
        +'<div class="dac-fi"><span>Temps</span><span class="v"><input data-f="min" type="text" inputmode="numeric" value="'+esc(S.form.min)+'" placeholder="min" oninput="SPORT.field(\'min\',this.value)" aria-label="Minutes"/><i>:</i><input data-f="s" type="text" inputmode="numeric" value="'+esc(S.form.s)+'" placeholder="s" oninput="SPORT.field(\'s\',this.value)" aria-label="Secondes"/></span></div></div>'
        +'<div class="dac-calc" id="spCalc">'+calcHtml()+'</div>'
        +'<div class="dac-form three">'+inC('dplus','D&#xE9;nivel&#xE9;','m','numeric')+inC('kcal','Calories','','numeric')+inC('cad','Cadence','','numeric')+inC('hr','FC moy.','','numeric')+inC('hrMax','FC max','','numeric')+'</div>'
        +effC('Effort')+dacQ('Une douleur&#x202F;?')+'<div class="dac-ops">'+PAINS.map(function(p){ return dacOpt(p.name,(S.form.pain||'')===p.id,'SPORT.setPain(\''+p.id+'\')'); }).join('')+'</div>'+comC()+'</div>';
      foot=(S.logId?txC('Annuler','SPORT.close()'):txC('Abandonner','SPORT.abandon()'))+ctaC('Enregistrer','SPORT.saveRun()');
    } else if(S.step==='other'){
      var o=OTHERS.find(function(x){ return x.id===S.sport; })||OTHERS[OTHERS.length-1];
      h=hdrC(S.logId?'Modifier':'Autre sport','')+'<div class="as-scroll dac-end"><div class="dac-sp-t"><span class="ic">'+dacI(DAC_SP[o.id]||'dots')+'</span><div class="dac-name">'+(S.sport==='autre'?'Autre sport':esc(o.name))+'</div></div>'
        +(S.sport==='autre'||S.logId?'<div class="dac-form"><label class="dac-fi l"><span>Sport</span><span class="v"><input data-f="name" type="text" value="'+esc(S.form.name)+'" placeholder="Tennis, padel&#x2026;" oninput="SPORT.field(\'name\',this.value)"/></span></label></div>':'')
        +'<div class="dac-form">'+inC('dur','Dur&#xE9;e','min','numeric','60')+'</div>'+whenC()+effC('Intensit&#xE9;')+comC()+'</div>';
      foot=(S.logId?txC('Annuler','SPORT.close()'):sqC('SPORT.back()','back','Retour'))+ctaC('Enregistrer','SPORT.saveOther()');
    }
    return h+'<div class="as-foot dac-foot">'+foot+'</div>';
  }
  function render(){
    var body=document.getElementById('spBody'); if(!body||!S) return;
    // même étape re-rendue : on garde la position (sinon un tap sur l'effort remonterait la page) et les entrées ne rejouent pas
      var sc=body.querySelector('.as-scroll'), k=S.step+'|'+(S.warmIdx||0), same=body.getAttribute('data-k')===k&&!!sc, y=same?sc.scrollTop:0;
      body.innerHTML=renderC(); body.setAttribute('data-k',k); body.classList.toggle('as-still',same);
      if(same){ sc=body.querySelector('.as-scroll'); if(sc) sc.scrollTop=y; }
      if(S.step==='run'||(S.step==='warm'&&S.stepEnd)) ensureTick(); else stopTick();
      return;
  }

  // ── carte du jour (modal calendrier) ──
  function dayCardHtml(l){
    var meta=[];
    if(l.time) meta.push('&#x1F551; '+esc(l.time));
    var h;
    if(l.sport==='course'){
      var r=l.run||{};
      var stats=[];
      stats.push(['Temps',fmtDur(r.sec)]);
      if(fmtSpeed(r.sec,r.km)) stats.push(['Vitesse',fmtSpeed(r.sec,r.km)]);
      if(r.dplus!=null) stats.push(['D&#xE9;nivel&#xE9; +',Math.round(r.dplus)+' m']);
      if(r.hr!=null) stats.push(['FC moy.',Math.round(r.hr)+' bpm']);
      if(r.hrMax!=null) stats.push(['FC max',Math.round(r.hrMax)+' bpm']);
      if(r.cad!=null) stats.push(['Cadence',Math.round(r.cad)+' pas/min']);
      if(r.kcal!=null) stats.push(['Calories',Math.round(r.kcal)+' kcal']);
      if(r.effort!=null) stats.push(['Effort',EFFORT[r.effort]||'']);
      var pain=PAINS.find(function(p){ return p.id===(r.pain||''); });
      h='<div class="hc-log dm-t-course">'
        +'<div class="hc-chips"><span class="chip chip-course">&#x1F3C3; Course</span>'+(r.warmup?'<span class="chip chip-course-soft">&#xE9;chauffement &#x2713;</span>':'')+'</div>'
        +'<div class="hc-hero"><div class="hc-pts"><span class="hc-pts-v sp-km">'+(r.km?fmtKm(r.km):'&#x2014;')+'<small> km</small></span>'
        +'<span class="hc-pts-l">'+(fmtPace(r.sec,r.km)?'allure '+fmtPace(r.sec,r.km):'course')+'</span></div></div>'
        +'<div class="sp-stats">'+stats.map(function(s){ return '<div class="sp-stat"><b>'+s[1]+'</b><span>'+s[0]+'</span></div>'; }).join('')+'</div>'
        +(r.pain?'<div class="dm-live sp-pain">&#x1FA79; Douleur signal&#xE9;e : '+(pain?pain.name:esc(r.pain))+'</div>':'');
    } else {
      var nm=((l.sessions||[]).find(function(x){ return x.indexOf('autre:')===0; })||'autre:Sport').slice(6);
      var o=OTHERS.find(function(x){ return x.id===l.sport; });
      h='<div class="hc-log dm-t-maison">'
        +'<div class="hc-chips"><span class="chip chip-maison">'+(o?o.ico:'&#x1F938;')+' '+esc(nm)+'</span></div>'
        +'<div class="hc-hero"><div class="hc-pts"><span class="hc-pts-v sp-km">'+(l.duration_min||'&#x2014;')+'<small> min</small></span>'
        +'<span class="hc-pts-l">'+(l.effort!=null?'intensit&#xE9; '+EFFORT[l.effort].toLowerCase():'autre sport')+'</span></div></div>';
    }
    return h+(meta.length?'<div class="hc-meta">'+meta.join('&#x2002;&#xB7;&#x2002;')+'</div>':'')
      +(l.comment?'<div class="dm-comment">&#xAB;&#x202F;'+esc(l.comment)+'&#x202F;&#xBB;</div>':'')
      +'<div class="dm-actrow"><button class="dle-edit" data-id="'+l.id+'">&#x270E; Modifier</button>'
      +'<button class="dle-del" data-id="'+l.id+'" title="Supprimer">&#x1F5D1;</button></div></div>';
  }

  return {open:open,resume:resume,active:active,close:close,abandon:abandon,back:back,startRun:startRun,runWhere:runWhere,gym:gym,
    warmGoto:warmGoto,warmNext:warmNext,go:go,stepTimer:stepTimer,finish:finish,pickOther:pickOther,
    field:field,setEffort:setEffort,setPain:setPain,saveRun:saveRun,saveOther:saveOther,edit:edit,
    dayCardHtml:dayCardHtml,_test:{targetKm:targetKm,fmtPace:fmtPace,fmtSpeed:fmtSpeed,fmtDur:fmtDur}};
})();
