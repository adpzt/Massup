"use strict";
/* ═══ 👟 PAS & ACTIVITÉ (29/09/2026) — commun aux deux apps (MASSUP Adrien · MASSUP Melati) ═══
   Demande Adrien : un endroit DÉDIÉ au nombre de pas, relié à l'app Santé, avec tout l'historique
   et le reste de l'activité. Couleurs : < 6 000 rouge · 6 000 gris · 8 000 vert · 10 000 gold.
   Objectif : MOYENNE de la semaine ≥ 8 000 → compte dans la note de semaine.
   Une web app ne peut PAS lire HealthKit : c'est un Raccourci iOS (automatisation, sans rien toucher)
   qui envoie les totaux journaliers et, si configuré, les heures à /api/health?t=CODE
   → table Supabase health_days (health.sql) → l'app lit ses
   propres jours et les garde dans DB.health (donc aussi dans la sauvegarde user_state).
   Saisie manuelle possible (utilisée seulement quand Santé n'a rien envoyé pour ce jour). */
var STEPS=(function(){
  var A=null, $=function(id){ return document.getElementById(id); };
  var GOAL=8000, WEEK_GOAL=55000, SC='MASSUP Santé';
  var MET={kcal:{ico:'🔥',lbl:'Énergie active',u:'kcal',dec:0},km:{ico:'📏',lbl:'Distance',u:'km',dec:1},exo:{ico:'⏱',lbl:'Minutes d’exercice',u:'min',dec:0},floors:{ico:'🪜',lbl:'Étages montés',u:'',dec:0}};
  function ymd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
  function today(){ return ymd(new Date()); }
  function addD(s,n){ var d=new Date(s+'T12:00:00'); d.setDate(d.getDate()+n); return ymd(d); }
  function monOf(s){ var d=new Date(s+'T12:00:00'); d.setDate(d.getDate()-((d.getDay()+6)%7)); return ymd(d); }
  function dm(s){ var p=s.split('-'); return p[2]+'/'+p[1]; }
  function fmt(n){ return Math.round(n).toLocaleString('fr-FR'); }
  function k1(n){ return n>=1000?String(Math.round(n/100)/10).replace('.',',')+'k':String(Math.round(n)); }
  function H(){ var db=A.db(); if(!db.health) db.health={}; return db.health; }
  function meta(){ var db=A.db(); if(!db.healthMeta) db.healthMeta={}; return db.healthMeta; }
  // Valeur du jour : Santé d'abord, sinon la saisie manuelle
  function hourlySteps(d){
    var e=H()[d]; if(!e) return null;
    var sum=0,n=0;
    for(var i=0;i<24;i++){ var v=e['steps_h'+String(i).padStart(2,'0')]; if(v!=null){sum+=v;n++;} }
    return n?sum:null;
  }
  function stepsOf(d){ if(!A) return null; var e=H()[d]; if(!e) return null; if(e.steps!=null) return e.steps; if(e.ms!=null) return e.ms; return hourlySteps(d); }
  // Paliers de COULEUR (affichage seulement). Défaut (Melati) : 10 000 gold · 8 000 vert · 6 000 gris · sinon rouge.
  // MASSUP (05/11, demande Adrien, via adapter.tiers) : 7 000 vert · 5 000 gris · < 2 000 rouge sang · sinon rouge.
  // Le malus de la note (adapter.blood, < 1 000 pas) est un AUTRE seuil, inchangé.
  function TH(){ var t=A&&A.tiers||{}; return {gold:t.gold||10000,green:t.green||8000,gray:t.gray||6000,blood:t.blood||(A&&A.blood)||0}; }
  // Seuil « journée réussie » (stat « Jours à X pas », trait du graphique) = le palier vert de l'app
  function dayGoal(){ return TH().green; }
  function tier(v){ var t=TH(); return v==null?'none':v>=t.gold?'gold':v>=t.green?'green':v>=t.gray?'gray':(t.blood&&v<t.blood?'blood':'red'); }
  // Moyenne visée par jour : objectif de la semaine / 7 si l'app en fixe un (MASSUP : 50 000 → ~7 143)
  function avgGoal(){ return A&&A.weekGoal?A.weekGoal/7:GOAL; }
  // Libellé de l'objectif : par semaine si l'app en fixe un (MASSUP), sinon par jour
  function goalTxt(){ return A&&A.weekGoal?fmt(A.weekGoal)+' pas par semaine':fmt(GOAL)+' pas par jour'; }
  // Semaine : moyenne sur les jours RENSEIGNÉS (jusqu'à aujourd'hui)
  function week(mon){
    var t=today(), days=[], sum=0, n=0;
    for(var i=0;i<7;i++){ var d=addD(mon,i), v=stepsOf(d); days.push({d:d,v:v,fut:d>t}); if(v!=null&&d<=t){ sum+=v; n++; } }
    return {mon:mon,days:days,n:n,avg:n?sum/n:null,sum:sum};
  }
  function selectCardDate(date){
    cardSelectedDate=date;
    var el=$('stCard'); if(el) el.innerHTML=cardHtml();
  }
  // Points dans la note de semaine (max = poids fixé par l'app) — null si < 4 jours renseignés (pas de pénalité à l'aveugle)
  function weekPts(mon,max){
    if(!A) return null;
    // 03/11 (incohérence ① du 28/10) : une semaine PASSÉE se note aussi avec ses pas — sinon, dès le lundi, la note de la
    // semaine écoulée était recalculée sans eux (×20/18). Il faut toujours ≥ 4 jours renseignés (pas de pénalité à l'aveugle).
    var w=week(mon), cur=mon===monOf(today());
    if(w.n<(cur?1:4)||w.avg==null) return null;
    // Paliers proportionnels à la moyenne visée g (8 000 par défaut : 6 000 / 8 000 / 10 000 = 0,75 g / g / 1,25 g)
    var a=w.avg, g=avgGoal(), f=a>=1.25*g?1:a>=g?0.75+0.25*(a-g)/(0.25*g):a>=0.75*g?0.3+0.45*(a-0.75*g)/(0.25*g):Math.max(0,0.3*(a-0.375*g)/(0.375*g));
    return Math.round(f*max*10)/10;
  }
  // Jours PASSÉS de la semaine sous le seuil « rouge sang » (adapter.blood) — malus de la note (MASSUP)
  function bloodDays(mon){
    if(!A||!A.blood) return 0;
    var t=today(), n=0;
    for(var i=0;i<7;i++){ var d=addD(mon,i), v=stepsOf(d); if(d<t&&v!=null&&v<A.blood) n++; }
    return n;
  }

  /* ── Synchro : lecture de SES jours dans health_days (RLS) ── */
  var _pullAt=0, _status=null, _refreshUntil=0; // null | 'ok' | 'notable' | 'off' | 'err'
  async function pull(force){
    if(!A) return Promise.resolve();
    var sb=A.sb&&A.sb(); if(!sb){ _status='off'; return Promise.resolve(); }
    if(!force&&Date.now()-_pullAt<60000) return Promise.resolve();
    _pullAt=Date.now();
    var since=addD(today(),-370), offset=0, pageSize=1000, rows=[];
    try{
      while(true){
        // 02/11 : la nutrition (nu_*) et les pesées (bw_*) vivent à part — elles ne doivent pas grossir DB.health (snapshot cloud)
        var r=await sb.from('health_days').select('d,k,v').gte('d',since).not('k','like','nu_*').not('k','like','bw_*').order('d').order('k').range(offset,offset+pageSize-1);
        if(r.error){ _status=/does not exist|42P01|schema cache/i.test((r.error.message||'')+(r.error.code||''))?'notable':'err'; rerenderOpen(); return; }
        var page=r.data||[];
        rows=rows.concat(page);
        if(page.length<pageSize) break;
        offset+=pageSize;
      }
      _status='ok';
      var h=H(), changed=false, last=meta().last||'';
      rows.forEach(function(row){
        var e=h[row.d]||(h[row.d]={}), v=Number(row.v);
        if(row.k==='steps'||/^steps_h\d{2}$/.test(row.k)) v=Math.round(v); else v=Math.round(v*10)/10;
        if(e[row.k]!==v){ e[row.k]=v; changed=true; }
        if(row.d>last) last=row.d;
      });
      if(changed||meta().last!==last){ meta().last=last; meta().syncAt=Date.now(); A.save(); }
      if(changed){
        try{ A.onChange(); }catch(e){}
        if(Date.now()<_refreshUntil) A.toast('✅ Données Santé reçues dans MASSUP');
      }
      rerenderOpen();
    }catch(e){ _status='err'; rerenderOpen(); }
  }
  function ensureToken(){
    var sb=A.sb&&A.sb(); if(!sb) return Promise.resolve(null);
    if(meta().token) return Promise.resolve(meta().token);
    return sb.auth.getUser().then(function(res){
      var uid=res.data&&res.data.user&&res.data.user.id; if(!uid) return null;
      return sb.from('health_tokens').select('token').eq('user_id',uid).maybeSingle().then(function(r){
        if(r.error){ _status=/does not exist|42P01|schema cache/i.test(r.error.message||'')?'notable':'err'; rerenderOpen(); return null; }
        if(r.data&&r.data.token){ meta().token=r.data.token; A.save(); return r.data.token; }
        var a=new Uint8Array(12); crypto.getRandomValues(a);
        var tok=A.app.slice(0,1)+'-'+Array.prototype.map.call(a,function(b){return ('0'+b.toString(16)).slice(-2);}).join('');
        return sb.from('health_tokens').insert({user_id:uid,token:tok,app:A.app}).then(function(w){
          if(w.error){ _status=/does not exist|42P01|schema cache/i.test(w.error.message||'')?'notable':'err'; rerenderOpen(); return null; }
          meta().token=tok; A.save(); return tok;
        });
      });
    });
  }
  function link(){ return meta().token?location.origin+'/api/health?t='+meta().token:null; }

  /* ── Bloc « 👟 Pas » du Bilan ── */
  function cardHtml(){
    var t=today(), v=stepsOf(t), w=week(monOf(t)), J=['L','M','M','J','V','S','D'];
    if(A.app==='adrien'){
      if(!w.days.some(function(x){return x.d===cardSelectedDate;})) cardSelectedDate=t;
      var selected=cardSelectedDate||t, selectedValue=stepsOf(selected);
      var selectedLabel=selected===t?'Aujourd’hui':selected===addD(t,-1)?'Hier':new Date(selected+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
      return '<section class="st-card st-card-modern">'
        +'<div class="st-top"><span class="st-ttl">👟 Pas</span><div class="st-card-actions">'
        +'<button class="st-card-action" type="button" onclick="STEPS.refresh()" aria-label="Actualiser les pas avec le raccourci" title="Actualiser avec Raccourcis">↻</button>'
        +'<button class="st-card-action" type="button" onclick="STEPS.open()" aria-label="Ouvrir la page Pas" title="Ouvrir en grand">⛶</button></div></div>'
        +'<div class="st-card-selected"><strong class="t-'+tier(selectedValue)+'">'+(selectedValue!=null?fmt(selectedValue):'—')+'</strong><span>'+selectedLabel+'</span></div>'
        +'<div class="st-card-weekline"><span>Moyenne cette semaine</span><strong class="t-'+tier(w.avg)+'">'+(w.avg!=null?fmt(w.avg):'—')+'</strong><small>'+fmt(w.sum)+' / '+fmt(WEEK_GOAL)+' pas</small></div>'
        +'<div class="st-week-progress" role="progressbar" aria-label="Progression de l’objectif de pas de la semaine" aria-valuemin="0" aria-valuemax="'+WEEK_GOAL+'" aria-valuenow="'+Math.min(WEEK_GOAL,w.sum)+'"><i style="width:'+Math.min(100,w.sum/WEEK_GOAL*100)+'%"></i></div>'
        +cardWeek(w,selected)+'</section>';
    }
    var mx=12000; w.days.forEach(function(x){ if(x.v>mx) mx=x.v; });
    var bars=w.days.map(function(x,i){
      var hgt=x.v!=null?Math.max(6,Math.round(x.v/mx*100)):0;
      return '<div class="st-bd'+(x.d===t?' now':'')+(x.fut?' fut':'')+'"><span class="st-bv">'+(x.v!=null?k1(x.v):'')+'</span><span class="st-bc"><i class="t-'+tier(x.v)+'" style="height:'+hgt+'%"></i><b class="st-g8" style="bottom:'+(8000/mx*100)+'%"></b></span><span class="st-bl">'+J[i]+'</span></div>';
    }).join('');
    var avgT=tier(w.avg);
    var sync=meta().syncAt?'Santé · '+ago(meta().syncAt):(meta().token?'en attente du Raccourci':'relie l’app Santé ›');
    return '<button class="st-card" type="button" onclick="STEPS.open()">'
      +'<div class="st-top"><span class="st-ttl">👟 Pas</span><span class="st-sync">'+sync+'</span></div>'
      +'<div class="st-main"><div class="st-now t-'+tier(v)+'"><b>'+(v!=null?fmt(v):'—')+'</b><small>aujourd’hui</small></div>'
      +'<div class="st-avg"><span class="st-avgv t-'+avgT+'">'+(w.avg!=null?fmt(w.avg):'—')+'</span><small>moyenne de la semaine · obj. '+fmt(avgGoal())+'</small>'
      +'<span class="st-bar"><i class="t-'+avgT+'" style="width:'+(w.avg!=null?Math.min(100,w.avg/10000*100):0)+'%"></i><b style="left:80%"></b></span></div></div>'
      +'<div class="st-week">'+bars+'</div>'
      +'</button>';
  }
  function ago(ts){ var m=Math.round((Date.now()-ts)/60000); return m<1?'à l’instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j'; }
  function renderCard(){
    if(!A) return;
    var host=$('bilanWeekNut'); if(!host) return;
    var el=$('stCard');
    if(!el){ el=document.createElement('div'); el.id='stCard'; host.parentNode.insertBefore(el,host.nextSibling); }
    el.innerHTML=cardHtml();
    pull(false);
  }

  /* ── Écran complet ── */
  var ST={mode:'week',anchor:today(),selected:null,touchX:null,touchY:null};
  var cardSelectedDate=today();
  function ensureOv(){
    var ov=$('stOverlay'); if(ov) return ov;
    ov=document.createElement('div'); ov.className='as-overlay st-overlay'+(A.app==='adrien'?' st-overlay-adrien':''); ov.id='stOverlay';
    ov.innerHTML='<div class="as-frame" aria-hidden="true"></div><div class="as-body" id="stBody"></div>';
    document.body.appendChild(ov); return ov;
  }
  function open(){
    if(A.app==='adrien'){
      ST.mode='week'; ST.anchor=today();
      var selectedDate=cardSelectedDate, monday=monOf(ST.anchor);
      if(selectedDate<monday||selectedDate>addD(monday,6)) selectedDate=ST.anchor;
      ST.selected=(new Date(selectedDate+'T12:00:00').getDay()+6)%7;
    }
    ST.pick=null; // DA Courant : rien de choisi à l'ouverture = la moyenne de la période
    ensureOv().classList.add('open'); document.body.style.overflow='hidden'; render(); if(A.app==='adrien'&&dac()) DACD.enter(ensureOv()); pull(true); ensureToken().then(function(){ render(); });
  }
  function close(){ if($('stDcdSheet')) $('stDcdSheet').remove(); var ov=$('stOverlay'); if(ov) ov.classList.remove('open'); document.body.style.overflow=''; try{ A.onChange(); }catch(e){} }
  function rerenderOpen(){ var ov=$('stOverlay'); if(ov&&ov.classList.contains('open')) render(); else { var c=$('stCard'); if(c) c.innerHTML=cardHtml(); } }
  function monthStart(s,delta){
    var d=new Date(s+'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth()+delta); return ymd(d);
  }
  function monthEnd(s){ return addD(monthStart(s,1),-1); }
  function monthDays(s){ return Number(monthEnd(s).slice(8,10)); }
  function avgDays(start,end){
    var sum=0,n=0;
    for(var d=start;d<=end&&d<=today();d=addD(d,1)){ var v=stepsOf(d); if(v!=null){sum+=v;n++;} }
    return {v:n?sum/n:null,n:n,sum:sum};
  }
  function periodData(){
    var t=today(), pts=[], start,end,hasHourly=false;
    if(ST.mode==='day'){
      start=ST.anchor; end=start;
      var hours=H()[start]||{}, latestHour=0, dayLabel=new Date(start+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
      for(var hour=0;hour<24;hour++){
        var hv=hours['steps_h'+String(hour).padStart(2,'0')];
        if(hv!=null){hasHourly=true;latestHour=hour;}
        pts.push({start:start,end:start,v:hv==null?null:hv,n:hv==null?0:1,sum:hv||0,hour:hour,l:String(hour)+' h',detail:String(hour).padStart(2,'0')+':00–'+String((hour+1)%24).padStart(2,'0')+':00'});
      }
      if(A.app!=='adrien'){
        var dayValue=stepsOf(start);
        pts=[{start:start,end:end,v:dayValue,n:dayValue==null?0:1,sum:dayValue||0,l:'Jour',detail:dayLabel}];
        hasHourly=false;
      } else if(hasHourly) pts.forEach(function(p){ if(p.hour%3!==0) p.l=''; });
      pts.hourlyDate=dayLabel;
      pts.selectedHour=hasHourly?latestHour:Math.min(new Date().getHours(),23);
    } else if(ST.mode==='week'){
      start=monOf(ST.anchor); end=addD(start,6);
      for(var d=start;d<=end;d=addD(d,1)){
        var v=stepsOf(d), future=d>t;
        pts.push({start:d,end:d,v:v,n:v==null||future?0:1,sum:v||0,l:new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'short'}).replace('.',''),detail:new Date(d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})});
      }
    } else if(ST.mode==='month'){
      start=monthStart(ST.anchor,0); end=monthEnd(start);
      for(var md=start;md<=end;md=addD(md,1)){
        var mv=stepsOf(md), isFuture=md>t, label=Number(md.slice(8,10));
        pts.push({start:md,end:md,v:mv,n:mv==null||isFuture?0:1,sum:mv||0,l:label%5===1||label===monthDays(start)?String(label):'',detail:new Date(md+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'})});
      }
    } else {
      var year=Number(ST.anchor.slice(0,4));
      start=year+'-01-01'; end=year+'-12-31';
      for(var m=0;m<12;m++){
        var mStart=year+'-'+String(m+1).padStart(2,'0')+'-01', mEnd=monthEnd(mStart), avg=avgDays(mStart,mEnd);
        var monthName=new Date(mStart+'T12:00:00').toLocaleDateString('fr-FR',{month:'short'}).replace('.','');
        pts.push({start:mStart,end:mEnd,v:avg.v,n:avg.n,sum:avg.sum,l:monthName,detail:new Date(mStart+'T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'})});
      }
    }
    var selectedIndex=ST.mode==='day'&&pts.selectedHour!=null?pts.selectedHour:0;
    if(ST.mode==='week') selectedIndex=Math.max(0,Math.min(6,(new Date(ST.anchor+'T12:00:00').getDay()+6)%7));
    else if(ST.mode==='month') selectedIndex=Math.max(0,Math.min(pts.length-1,Number(ST.anchor.slice(8,10))-1));
    else if(ST.mode==='year') selectedIndex=Number(ST.anchor.slice(5,7))-1;
    ST.selected=Math.max(0,Math.min(pts.length-1,ST.selected==null?selectedIndex:ST.selected));
    return {pts:pts,start:start,end:end,selectedIndex:selectedIndex,hasHourly:hasHourly};
  }
  function chartHtml(){
    var data=periodData(), pts=data.pts, selected=pts[ST.selected];
    var max=12000; pts.forEach(function(p){if(p.v>max) max=p.v;});
    var modeLabel={day:'Jour',week:'Semaine',month:'Mois',year:'Année'}[ST.mode];
    var title=ST.mode==='day'?pts.hourlyDate||selected.detail:ST.mode==='week'?dm(data.start)+' – '+dm(data.end):ST.mode==='month'?new Date(data.start+'T12:00:00').toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):String(data.start.slice(0,4));
    var bars=pts.map(function(p,i){
      var ht=p.v==null?0:Math.max(3,Math.round(p.v/max*100));
      var selectedClass=i===ST.selected?' selected':'';
      var avgMode=ST.mode==='year';
      return '<button type="button" class="st-point'+(ST.mode==='month'?' dense':'')+(p.hour!=null?' hour-point':'')+selectedClass+(p.v==null?' empty':'')+'" onclick="STEPS._select('+i+')" aria-pressed="'+(i===ST.selected)+'" aria-label="'+p.detail+' : '+(p.v==null?'aucune donnée':fmt(p.v)+(avgMode?' pas de moyenne par jour':' pas'))+'">'
        +'<span class="st-point-val">'+(p.v==null?'':fmt(p.v))+'</span><span class="st-point-track"><i class="t-'+tier(p.v)+'" style="height:'+ht+'%"></i>'+(p.hour==null?'<b class="st-goal-line" style="bottom:'+Math.min(100,dayGoal()/max*100)+'%"></b>':'')+'</span><span class="st-point-label">'+p.l+'</span></button>';
    }).join('');
    var dailyValue=ST.mode==='day'?stepsOf(ST.anchor):null;
    var value=selected&&selected.v!=null?fmt(selected.v):ST.mode==='day'&&!data.hasHourly&&dailyValue!=null?fmt(dailyValue):'—';
    var valueLabel=ST.mode==='year'?'pas · moyenne par jour':ST.mode==='day'&&data.hasHourly?'pas · '+selected.detail:'pas';
    var detail='';
    if(A.app==='adrien'){
      if(ST.mode==='day') detail=data.hasHourly?(selected&&selected.v!=null?'Total sur cette heure':'Aucune donnée pour cette heure'):'Total de la journée';
      else if(selected&&selected.v!=null) detail=ST.mode==='year'?'moyenne quotidienne':ST.mode==='week'||ST.mode==='month'?'Total du jour sélectionné':'';
    } else detail=selected?(selected.n?selected.n+' jour'+(selected.n>1?'s':'')+' avec données'+(ST.mode==='week'||ST.mode==='month'?' · '+fmt(selected.sum)+' pas au total':''):'aucune donnée pour cette période'):'';
    var detailLine=A.app==='adrien'?detail:(selected?selected.detail:'')+(detail?' · '+detail:'');
    var totalLine=A.app==='adrien'&&ST.mode==='week'?'<div class="st-period-total"><span>Total cette semaine</span><strong>'+fmt(week(monOf(ST.anchor)).sum)+'</strong></div>':'';
    // MASSUP : plus de vue Jour (02/11, Adrien : « ça sert à rien ») — Melati la garde
    var rangeButtons='<div class="st-rng">'+[['day','Jour'],['week','Semaine'],['month','Mois'],['year','An']].filter(function(x){ return A.app!=='adrien'||x[0]!=='day'; }).map(function(x){return '<button type="button" class="'+(ST.mode===x[0]?'on':'')+'" onclick="STEPS._mode(\''+x[0]+'\')">'+x[1]+'</button>';}).join('')+'</div>';
    var chartHead=A.app==='adrien'?'<div class="st-chart-head st-chart-head-modern">'+rangeButtons+'</div>':'<div class="st-chart-head"><div><div class="st-chart-title">Historique</div><div class="st-chart-date">'+title+'</div></div>'+rangeButtons+'</div>';
    var chart=ST.mode==='day'&&A.app==='adrien'&&!data.hasHourly
      ?'<div class="st-chart-wrap st-hourly-empty">Le détail heure par heure apparaîtra dès que le Raccourci iOS enverra une valeur par heure, de <code>steps_h00</code> à <code>steps_h23</code>. Le total journalier reste affiché ci-dessus.</div>'
      :'<div class="st-chart-wrap" data-mode="'+ST.mode+'"><div class="st-chart-bars mode-'+ST.mode+(A.app==='adrien'?' adrien':'')+(ST.mode==='day'&&data.hasHourly?' hourly':'')+'">'+bars+'</div></div>';
    return chartHead
      +'<div class="st-chart-nav"><button type="button" onclick="STEPS._pageBtn(-1)" aria-label="Période précédente">‹</button><span>'+modeLabel+' · '+title+'</span><button type="button" onclick="STEPS._pageBtn(1)" aria-label="Période suivante" '+(data.end>=today()?'disabled':'')+'>›</button></div>'
      +'<div class="st-chart-detail"><strong class="t-'+tier(selected&&selected.v)+'">'+value+'</strong><span>'+valueLabel+'</span><small>'+detailLine+'</small></div>'
      +totalLine
      +chart
      +'<div class="st-chart-foot">'+(A.app==='adrien'&&ST.mode==='day'?data.hasHourly?'Pas par heure · total de la journée affiché dans les statistiques':'Total journalier · objectif '+fmt(GOAL)+' par jour':(A&&A.weekGoal?'Pas quotidiens · objectif '+goalTxt():'Pas quotidiens · objectif '+fmt(GOAL)+' par jour'))+'</div>';
  }
  // ── Balayage fluide (13/12, Adrien : « quand je slide il n'y a pas de transition, c'est instantané ») ──
  // Commun aux graphiques Pas (MASSUP + Melati) et Sommeil (sleep.js) : le graphique suit le doigt, part sur le côté
  // si le geste est franc (> 55 px), puis la nouvelle période ARRIVE de l'autre côté ; sinon il revient en place.
  // go(dir) change de période et re-rend (renvoie false si impossible) ; get() = le graphique (nouveau) à animer.
  var REDUCED=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function slideIn(el,dir){
    if(!el||!el.style||REDUCED) return;
    el.style.transition='none'; el.style.transform='translateX('+(dir>0?28:-28)+'%)'; el.style.opacity='0';
    void el.offsetWidth;
    el.style.transition='transform .26s cubic-bezier(.2,.8,.3,1),opacity .2s ease-out'; el.style.transform=''; el.style.opacity='';
  }
  function slideGo(get,go,dir){
    var el=get(); if(!go(dir)){ if(el&&el.style){ el.style.transition='transform .2s ease-out'; el.style.transform=''; } return; }
    slideIn(get(),dir);
  }
  function swipe(wrap,get,go,canGo){
    if(!wrap||wrap._stSwipe||!wrap.addEventListener) return; wrap._stSwipe=1;
    if(wrap.style) wrap.style.touchAction='pan-y'; // le geste horizontal reste à nous, le défilement vertical à la page
    var x0=null,y0=0,dx=0,drag=null;
    wrap.addEventListener('pointerdown',function(e){ x0=e.clientX; y0=e.clientY; dx=0; drag=null; });
    wrap.addEventListener('pointermove',function(e){
      if(x0==null) return; dx=e.clientX-x0; var dy=e.clientY-y0;
      if(drag===null){ if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.2) drag=true; else if(Math.abs(dy)>8){ drag=false; x0=null; return; } else return; }
      if(!drag||REDUCED) return;
      var el=get(); if(!el||!el.style) return;
      var resist=canGo&&!canGo(dx<0?1:-1)?0.25:0.9; // bord (période future) : élastique
      el.style.transition='none'; el.style.transform='translateX('+(dx*resist).toFixed(1)+'px)';
    });
    function end(e,cancel){
      if(x0==null){ return; } x0=null;
      var el=get(), dir=dx<0?1:-1; if(el&&!el.style) el=null;
      if(!cancel&&drag&&Math.abs(dx)>55&&(!canGo||canGo(dir))){
        if(e&&e.preventDefault) e.preventDefault();
        if(el&&!REDUCED){ el.style.transition='transform .14s ease-in,opacity .14s ease-in'; el.style.transform='translateX('+(dir>0?-28:28)+'%)'; el.style.opacity='0';
          setTimeout(function(){ slideGo(get,go,dir); },140); }
        else slideGo(get,go,dir);
        wrap._stSwiped=Date.now(); // le « click » qui suit un balayage ne choisit pas de barre
      } else if(el){ el.style.transition='transform .2s ease-out'; el.style.transform=''; }
      drag=null;
    }
    wrap.addEventListener('pointerup',function(e){ end(e,false); });
    wrap.addEventListener('pointercancel',function(){ end(null,true); });
    wrap.addEventListener('click',function(e){ if(wrap._stSwiped&&Date.now()-wrap._stSwiped<400){ e.stopPropagation(); e.preventDefault(); } },true);
  }
  function chartEl(){ var body=$('stBody'); return body&&body.querySelector('.st-chart-bars,.dcd-slide'); } // .dcd-slide : DA Courant
  function bindChartSwipe(){
    var body=$('stBody'), wrap=body&&body.querySelector('.st-chart-wrap'); if(!wrap) return;
    if(A.app==='adrien'&&dac()) return DACD.pager(DCD_PG);
    swipe(wrap,chartEl,function(dir){ return page(dir,true); },canPage);
  }
  function canPage(direction){ return !(direction>0&&periodData().end>=today()); }
  // Boutons ‹ › : même arrivée glissée que le balayage
  function pageBtn(direction){ if(A.app==='adrien'&&dac()) return DACD.turn(DCD_PG,direction); slideGo(chartEl,function(d){ return page(d,true); },direction); }
  function page(direction,quiet){
    if(!canPage(direction)) return false;
    if(ST.mode==='day') ST.anchor=addD(ST.anchor,direction);
    else if(ST.mode==='week') ST.anchor=addD(monOf(ST.anchor),direction*7);
    else if(ST.mode==='month') ST.anchor=monthStart(ST.anchor,direction);
    else ST.anchor=monthStart(ST.anchor,direction*12);
    ST.selected=null; ST.pick=null;
    updateHistory();
    return true;
  }
  function setMode(mode){
    if(['day','week','month','year'].indexOf(mode)<0) return;
    if(A.app==='adrien'&&mode==='day'&&ST.mode!=='day'){
      var current=periodData().pts[ST.selected];
      if(current) ST.anchor=current.start;
    }
    if(ST.pick){ ST.anchor=ST.pick; ST.pick=null; } // Courant : le jour (ou le mois) choisi devient la période affichée
    ST.mode=mode; ST.selected=null; updateHistory();
  }
  function selectPoint(i){
    var p=periodData().pts[i]; if(!p) return;
    if(A.app==='adrien'&&dac()){ if(p.start>today()) return; ST.pick=ST.pick===p.start?null:p.start; return updateHistory(); } // second appui = désélection
    if(A.app==='adrien'){
      ST.selected=i;
      if(ST.mode==='week') cardSelectedDate=p.start;
    }
    else if(ST.mode==='year'){ ST.anchor=p.start; ST.mode='month'; ST.selected=null; }
    else if(ST.mode==='month'||ST.mode==='week'){ ST.anchor=p.start; ST.mode='day'; ST.selected=0; }
    else ST.selected=i;
    updateHistory();
  }
  function updateHistory(){
    // 02/11 : cherché DANS la page Pas — la page Sommeil a aussi un .st-history ; ouverte avant, c'est elle qui était
    // mise à jour et la page Pas paraissait figée (bug signalé par Adrien : « je ne peux pas changer la vue »)
    var body=$('stBody'), el=body&&body.querySelector('.st-history'); if(!el) return;
    if(A.app==='adrien'&&dac()){ DACD.swap(el,dcdHistory()); bindChartSwipe(); return; }
    var scroll=el.closest('.as-scroll'), top=scroll?scroll.scrollTop:0;
    el.innerHTML=historyHtml();
    if(scroll) scroll.scrollTop=top;
    bindChartSwipe();
  }
  function historyHtml(){
    if(A.app==='adrien'&&dac()) return dcdHistory();
    var S=A.app==='adrien'?periodStats():allTimeStats(), h=chartHtml();
    if(S&&S.cards) h+='<div class="st-grid st-period-stats">'+S.cards.map(function(c){
      return '<div><b class="'+(c.tier?'t-'+c.tier:'')+'">'+c.value+'</b><small>'+c.label+(c.note?' · '+c.note:'')+'</small></div>';
    }).join('')+'</div>';
    else if(S) h+='<div class="st-grid">'
      +'<div><b class="t-'+tier(S.best.v)+'">'+fmt(S.best.v)+'</b><small>record · '+dm(S.best.d)+'</small></div>'
      +'<div><b class="t-'+tier(S.bw?S.bw.avg:null)+'">'+(S.bw?fmt(S.bw.avg):'—')+'</b><small>meilleure semaine'+(S.bw?' · '+dm(S.bw.mon):'')+'</small></div>'
      +'<div><b class="t-'+tier(S.avg)+'">'+fmt(S.avg)+'</b><small>moyenne depuis le '+dm(S.first)+'</small></div>'
      +'<div><b>'+(S.tot>=1e6?String(Math.round(S.tot/1e5)/10).replace('.',',')+' M':fmt(S.tot))+'</b><small>pas au total · '+S.n+' jours</small></div>'
      +'</div>';
    else h+='<p class="st-sub">L’historique apparaîtra dès le premier envoi du Raccourci.</p>';
    return h;
  }
  function periodStats(){
    var start,end,mode=ST.mode;
    if(mode==='day') start=end=ST.anchor;
    else if(mode==='week'){ start=monOf(ST.anchor); end=addD(start,6); }
    else if(mode==='month'){ start=monthStart(ST.anchor,0); end=monthEnd(start); }
    else { start=ST.anchor.slice(0,4)+'-01-01'; end=ST.anchor.slice(0,4)+'-12-31'; }
    var days=[],sum=0,goalDays=0,best=null;
    for(var d=start;d<=end&&d<=today();d=addD(d,1)){
      var v=stepsOf(d); if(v==null) continue;
      days.push({d:d,v:v}); sum+=v;
      if(v>=dayGoal()) goalDays++;
      if(!best||v>best.v) best={d:d,v:v};
    }
    if(!days.length) return null;
    if(mode==='day'){
      var record=H()[start]||{},activeHours=0,bestHour=null;
      for(var i=0;i<24;i++){
        var hv=record['steps_h'+String(i).padStart(2,'0')];
        if(hv!=null&&hv>0) activeHours++;
        if(hv!=null&&(!bestHour||hv>bestHour.v)) bestHour={hour:i,v:hv};
      }
      var daily=days[0].v;
      return {cards:[
        {value:fmt(daily),label:'Pas sur la journée',tier:tier(daily)},
        {value:activeHours?String(activeHours):'—',label:'Heures actives',note:activeHours?'sur 24':'détail horaire à synchroniser'},
        {value:bestHour?fmt(bestHour.v):'—',label:'Heure la plus active',note:bestHour?String(bestHour.hour).padStart(2,'0')+' h':'détail horaire à synchroniser',tier:bestHour?tier(bestHour.v):''},
        {value:daily>=GOAL?'Atteint':'À faire',label:'Objectif quotidien',note:daily>=GOAL?'✅':fmt(Math.max(0,GOAL-daily))+' pas restants'}
      ]};
    }
    var avg=sum/days.length, cards=[
      {value:fmt(sum),label:'Pas au total'},
      {value:fmt(avg),label:'Moyenne par jour',tier:tier(avg)},
      {value:fmt(best.v),label:'Meilleur jour',note:dm(best.d),tier:tier(best.v)},
      {value:String(goalDays)+' / '+days.length,label:'Jours à '+fmt(dayGoal())+' pas'}
    ];
    if(mode==='year'){
      var months={};
      days.forEach(function(x){ var key=x.d.slice(0,7); months[key]=(months[key]||0)+x.v; });
      var bestMonth=Object.keys(months).sort(function(a,b){return months[b]-months[a];})[0];
      cards[2]={value:bestMonth?fmt(months[bestMonth]):'—',label:'Mois le plus actif',note:bestMonth?new Date(bestMonth+'-01T12:00:00').toLocaleDateString('fr-FR',{month:'long'}):'',tier:bestMonth?tier(months[bestMonth]/days.filter(function(x){return x.d.slice(0,7)===bestMonth;}).length):''};
    }
    return {cards:cards,avg:avg,sum:sum,n:days.length,goalDays:goalDays,bestV:mode==='year'?(bestMonth?months[bestMonth]:null):best.v}; // avg… : lus par la DA Courant
  }
  function allTimeStats(){
    var h=H(), days=Object.keys(h).filter(function(d){ return stepsOf(d)!=null; }).sort();
    if(!days.length) return null;
    var best=null,tot=0; days.forEach(function(d){ var v=stepsOf(d); tot+=v; if(!best||v>best.v) best={d:d,v:v}; });
    var bw=null, m=monOf(days[0]), mEnd=monOf(today());
    for(;m<=mEnd;m=addD(m,7)){ var w=week(m); if(w.n>=4&&(!bw||w.avg>bw.avg)) bw=w; }
    return {n:days.length,first:days[0],best:best,tot:tot,avg:tot/days.length,bw:bw};
  }
  function render(){
    var body=$('stBody'); if(!body) return;
    var t=today(), v=stepsOf(t), w=week(monOf(t)), pw=week(addD(monOf(t),-7));
    if(A.app==='adrien'){
      periodData();
      if(dac()){ body.innerHTML=dcdPage(); bindChartSwipe(); return; }
      var h='<div class="as-hdr st-header"><div class="as-hdr-left"><button class="as-exit st-exit" onclick="STEPS.close()" title="Fermer" aria-label="Fermer">✕</button></div>'
        +'<div class="as-hdr-mid"><div class="as-hdr-title">👟 Pas</div><div class="as-hdr-sub">'+(meta().syncAt?'synchro '+ago(meta().syncAt):'objectif : '+goalTxt())+'</div></div>'
        +'<div class="as-hdr-right"></div></div>' // ↻ unique : en-tête du Bilan (02/11, Adrien)
        +'<div class="as-scroll st-scroll st-scroll-modern"><div class="wn-card st-history">'+historyHtml()+'</div>';
      var mets=Object.keys(MET).filter(function(k){return Object.keys(H()).some(function(d){return H()[d][k]!=null;});});
      if(mets.length){
        h+='<div class="wn-card st-sec st-activity"><div class="wn-title">Activité · app Santé</div><div class="st-grid">';
        mets.forEach(function(k){
          var m=MET[k], tv=(H()[t]||{})[k], s7=0,n7=0; for(var j=0;j<7;j++){var x=(H()[addD(t,-j)]||{})[k];if(x!=null){s7+=x;n7++;}}
          var f=function(x){return x==null?'—':(m.dec?String(Math.round(x*10)/10).replace('.',','):fmt(x));};
          h+='<div><b>'+m.ico+' '+f(tv)+(m.u?' <small>'+m.u+'</small>':'')+'</b><small>'+m.lbl+' · aujourd’hui</small><small class="st-7">moy. 7 j : '+f(n7?s7/n7:null)+'</small></div>';
        });
        h+='</div></div>';
      }
      var opts=''; for(var k=0;k<7;k++){var dd=addD(t,-k);opts+='<option value="'+dd+'">'+(k===0?'Aujourd’hui':k===1?'Hier':dm(dd))+'</option>';}
      h+='<details class="wn-card st-sec st-manual"><summary>Saisie à la main <small>(au cas où)</small></summary>'
        +'<p class="st-sub">Seulement si le Raccourci n’a rien envoyé pour ce jour — Santé reste prioritaire.</p>'
        +'<div class="st-man"><select id="stMd">'+opts+'</select><input id="stMv" type="number" inputmode="numeric" min="0" max="100000" placeholder="nb de pas"><button type="button" onclick="STEPS._manual()">OK</button></div></details>';
      if(_status==='notable'||_status==='err') h+='<p class="st-sync-error">'+(_status==='notable'?'Connexion Santé incomplète : vérifie l’installation Supabase.':'La synchronisation Santé a échoué. Vérifie la connexion puis actualise.')+'</p>';
      if(link()) h+='<div class="st-copy-link"><span>🔗 Lien du raccourci</span><button type="button" onclick="STEPS._copy()">Copier le lien</button></div>';
      h+='</div>';
      body.innerHTML=h;
      bindChartSwipe();
      return;
    }
    var h='<div class="as-hdr st-header"><div class="as-hdr-left"><button class="as-exit st-exit" onclick="STEPS.close()" title="Fermer" aria-label="Fermer">✕</button></div>'
      +'<div class="as-hdr-mid"><div class="as-hdr-title">👟 Pas</div><div class="as-hdr-sub">'+(meta().syncAt?'synchro Santé '+ago(meta().syncAt):'objectif : '+(A&&A.weekGoal?goalTxt():fmt(GOAL)+' de moyenne par semaine'))+'</div></div>'
      +'<div class="as-hdr-right"><button class="as-hbtn" onclick="STEPS.refresh()" title="Actualiser">↻</button></div></div>';
    h+='<div class="as-scroll st-scroll">';
    // Aujourd'hui
    var pct=v!=null?Math.min(1,v/10000):0, C=2*Math.PI*52;
    h+='<div class="st-hero"><svg viewBox="0 0 120 120" class="st-ring"><circle cx="60" cy="60" r="52" class="st-rbg"/><circle cx="60" cy="60" r="52" class="st-rfg t-'+tier(v)+'" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+(C*(1-pct)).toFixed(1)+'" transform="rotate(-90 60 60)"/></svg>'
      +'<div class="st-hc"><b class="t-'+tier(v)+'">'+(v!=null?fmt(v):'—')+'</b><small>pas aujourd’hui</small><em class="t-'+tier(v)+'">'+(v==null?'pas encore de données':v>=10000?'🥇 journée gold':v>=8000?'✅ objectif du jour':'encore '+fmt(8000-v)+' pour 8 000')+'</em></div></div>';
    // Semaine
    h+='<div class="wn-card st-sec st-week-card"><div class="wn-title">Cette semaine</div>'+cardWeek(w)
      +'<div class="st-wl"><span>Moyenne</span><b class="t-'+tier(w.avg)+'">'+(w.avg!=null?fmt(w.avg):'—')+'</b><em>'+(w.avg==null?'':w.avg>=avgGoal()?'objectif tenu ✅':'il manque '+fmt(avgGoal()-w.avg)+' / jour')+'</em></div>'
      +'<div class="st-wl"><span>Semaine dernière</span><b class="t-'+tier(pw.avg)+'">'+(pw.avg!=null?fmt(pw.avg):'—')+'</b><em>'+(pw.n?pw.n+' jours renseignés':'')+'</em></div>'
      +'</div>';
    // Historique
    h+='<div class="wn-card st-sec st-history">'+historyHtml()+'</div>';
    // Activité (le reste de Santé)
    var mets=Object.keys(MET).filter(function(k){ return Object.keys(H()).some(function(d){ return H()[d][k]!=null; }); });
    if(mets.length){
      h+='<div class="wn-card st-sec st-activity"><div class="wn-title">Activité · app Santé</div><div class="st-grid">';
      mets.forEach(function(k){
        var m=MET[k], tv=(H()[t]||{})[k], s7=0,n7=0; for(var j=0;j<7;j++){ var x=(H()[addD(t,-j)]||{})[k]; if(x!=null){ s7+=x; n7++; } }
        var f=function(x){ return x==null?'—':(m.dec?String(Math.round(x*10)/10).replace('.',','):fmt(x)); };
        h+='<div><b>'+m.ico+' '+f(tv)+(m.u?' <small>'+m.u+'</small>':'')+'</b><small>'+m.lbl+' · aujourd’hui</small><small class="st-7">moy. 7 j : '+f(n7?s7/n7:null)+'</small></div>';
      });
      h+='</div></div>';
    }
    // Saisie manuelle
    var opts=''; for(var k=0;k<7;k++){ var dd=addD(t,-k); opts+='<option value="'+dd+'">'+(k===0?'Aujourd’hui':k===1?'Hier':dm(dd))+'</option>'; }
    h+='<details class="wn-card st-sec st-manual"><summary>Saisie à la main <small>(au cas où)</small></summary>'
      +'<p class="st-sub">Seulement si le Raccourci n’a rien envoyé pour ce jour — Santé reste prioritaire.</p>'
      +'<div class="st-man"><select id="stMd">'+opts+'</select><input id="stMv" type="number" inputmode="numeric" min="0" max="100000" placeholder="nb de pas"><button type="button" onclick="STEPS._manual()">OK</button></div></details>';
    // Lien personnel utilisé dans le raccourci
    if(_status==='notable'||_status==='err') h+='<p class="st-sync-error">'+(_status==='notable'?'Connexion Santé incomplète : vérifie l’installation Supabase.':'La synchronisation Santé a échoué. Vérifie la connexion puis actualise.')+'</p>';
    if(link()) h+='<div class="st-copy-link"><span>🔗 Lien du raccourci</span><button type="button" onclick="STEPS._copy()">Copier le lien</button></div>';
    h+='</div>';
    var oldScroll=body.querySelector('.as-scroll'), scrollTop=oldScroll?oldScroll.scrollTop:0;
    body.innerHTML=h;
    var newScroll=body.querySelector('.as-scroll'); if(newScroll) newScroll.scrollTop=scrollTop;
    bindChartSwipe();
  }
  // ── DA « Courant » (16/12/2026) : même page sur le gabarit des détails du Bilan (v6.html, V.pas) — MASSUP seulement ──
  // Moyenne par jour en dégradé vert + barres (seuil du jour en pointillés), anneau de la semaine, 3 stats en verre,
  // liste des jours. Mêmes données et mêmes gestes (Semaine | Mois | An, barre touchée, ‹ › et balayage, saisie, lien).
  function dac(){ return typeof DACD!=='undefined'&&DACD&&DACD.on(); }
  function cap(s){ return String(s).replace(/^./,function(c){ return c.toUpperCase(); }); }
  function compact(n){ return n>=1e6?String(Math.round(n/1e5)/10).replace('.',',')+' M':n>=1e5?Math.round(n/1000)+' k':fmt(n); }
  var DCD_PG={wrap:function(){ var b=$('stBody'); return b&&b.querySelector('.dcd-chart'); },go:function(d){ return page(d,true); },peek:dcdPeek};
  function dfr(d,o){ return cap(new Date(d+'T12:00:00').toLocaleDateString('fr-FR',o)); }
  function sgn(n){ return (n>=0?'+':'−')+fmt(Math.abs(n)); }
  // Le graphique de la période affichée (aussi utilisé pour dessiner la période voisine pendant le balayage)
  function dcdChart(){
    var D=DACD, pts=periodData().pts, t=today(), yr=ST.mode==='year', si=ST.pick?pts.findIndex(function(p){ return p.start===ST.pick; }):-1;
    var max=dayGoal()*1.3; pts.forEach(function(p){ if(p.v>max) max=p.v; });
    var B=pts.map(function(p,i){ var tr=tier(p.v), fut=p.start>t; return {h:p.v==null||fut?0:Math.max(3,p.v/max*100),bad:tr==='red'||tr==='blood',sel:i===si,now:p.start<=t&&p.end>=t,na:p.v==null&&!fut,s:p.start,e:p.end,
      on:fut?null:'STEPS._select('+i+')',lbl:p.detail+' : '+(p.v==null?'aucune donnée':fmt(p.v)+(yr?' pas par jour en moyenne':' pas'))}; });
    return D.slide(B,pts.map(function(p){ return yr?p.l.charAt(0).toUpperCase():p.l; }),{goal:dayGoal()/max*100,goalLab:fmt(dayGoal()),sel:si,selLab:ST.mode==='month'&&si>=0?String(si+1):null});
  }
  function dcdPeek(dir){
    if(!canPage(dir)) return null;
    var k={anchor:ST.anchor,selected:ST.selected,pick:ST.pick}, h;
    ST.anchor=ST.mode==='week'?addD(monOf(ST.anchor),dir*7):monthStart(ST.anchor,ST.mode==='month'?dir:dir*12); ST.selected=null; ST.pick=null;
    try{ h=dcdChart(); } finally { ST.anchor=k.anchor; ST.selected=k.selected; ST.pick=k.pick; }
    return h;
  }
  function dcdRing(key,pct,lab,v,goal,sub){
    return '<div class="dcd-card dcd-ringc" data-dcd-b="'+key+'"><span class="dcd-ring"><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="bg" cx="20" cy="20" r="17"/><circle class="fg" cx="20" cy="20" r="17" pathLength="100" stroke-dasharray="100" stroke-dashoffset="'+(100-Math.max(0,Math.min(100,pct))).toFixed(1)+'"/></svg>'+DACD.ico('steps')+'</span>'
      +'<div class="dcd-ringc__t"><span class="dcd-lab">'+lab+'</span><b>'+DACD.num(v==null?'—':fmt(v),v==null?null:Math.round(v),'int','ring')+'<small>/ '+fmt(goal)+'</small></b><span class="dcd-sub">'+sub+'</span></div></div>';
  }
  function dcdHistory(){
    var D=DACD, data=periodData(), pts=data.pts, S=periodStats(), t=today(), yr=ST.mode==='year', sel=ST.pick?pts.filter(function(p){ return p.start===ST.pick; })[0]:null;
    var y=Number(data.start.slice(0,4)), ps=ST.mode==='week'?addD(data.start,-7):ST.mode==='month'?monthStart(data.start,-1):(y-1)+'-01-01';
    var pe=ST.mode==='week'?addD(data.end,-7):ST.mode==='month'?monthEnd(ps):(y-1)+'-12-31';
    var avg=S?S.avg:null, pa=avgDays(ps,pe).v, dl=avg!=null&&pa!=null?Math.round(avg-pa):null;
    var sh={day:'numeric',month:'short'}, title=ST.mode==='week'?dfr(data.start,sh)+' – '+dfr(data.end,sh):ST.mode==='month'?dfr(data.start,{month:'long',year:'numeric'}):String(y);
    var hero=D.hero('<div class="dcd-hero__h"><span class="dcd-lab">Moyenne par jour</span>'+D.seg([['week','Semaine',ST.mode==='week',"STEPS._mode('week')"],['month','Mois',ST.mode==='month',"STEPS._mode('month')"],['year','An',yr,"STEPS._mode('year')"]],'sm')+'</div>'
      +'<div class="dcd-hero__v">'+D.big(avg==null?'—':fmt(avg),avg==null?null:Math.round(avg),'int')
      +(dl!=null?'<span class="dcd-delta '+(dl>=0?'up':'dn')+'" data-dcd-t="dl">'+sgn(dl)+' <small>vs '+({week:'sem.',month:'mois',year:'an'})[ST.mode]+' préc.</small></span>':'')+'</div>'
      +D.chart(dcdChart(),'st-chart-wrap')+D.nav(title,'STEPS._pageBtn(-1)','STEPS._pageBtn(1)',data.end<t));
    var mid, st;
    if(sel){ // ── le jour choisi (ou le mois, en vue An)
      var v=sel.v, G=dayGoal(), now=sel.start===t, da=v!=null&&avg!=null?Math.round(v-avg):null;
      var lab=yr?dfr(sel.start,{month:'long',year:'numeric'}):now?'Aujourd’hui · '+new Date(t+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric'}):dfr(sel.start,{weekday:'long',day:'numeric',month:'long'});
      mid=dcdRing('day',v==null?0:v/G*100,lab,v,G,v==null?'aucune donnée':yr?'moyenne par jour':v>=G?'objectif du jour atteint':now?'encore '+fmt(G-v)+' pas aujourd’hui':fmt(G-v)+' sous l’objectif');
      var vs=['Vs moyenne',da==null?'—':sgn(da),'',da,'sg'], rk=pts.filter(function(p){ return p.v!=null&&p.start<=t; }), r=rk.filter(function(p){ return p.v>v; }).length+1;
      if(yr){ var gd=0,nd=0; for(var d=sel.start;d<=sel.end&&d<=t;d=addD(d,1)){ var x=stepsOf(d); if(x!=null){ nd++; if(x>=G) gd++; } } st=D.stats([vs,['Jours ≥ '+fmt(G),String(gd),'/ '+nd,gd,'int'],['Total',compact(sel.sum)]]); }
      else { var km=(H()[sel.start]||{}).km; st=D.stats([vs,['Rang',v==null?'—':String(r),v==null?'':'/ '+rk.length,v==null?null:r,'int'],km!=null?['Distance',String(Math.round(km*10)/10).replace('.',','),'km',km,'d1']:['Part du total',v==null||!S||!S.sum?'—':String(Math.round(v/S.sum*100)),'%',v==null||!S||!S.sum?null:Math.round(v/S.sum*100),'int']]); }
    } else { // ── l'anneau : la semaine en cours face à l'objectif de la semaine (50 000 pour MASSUP)
      var w=week(monOf(t)), WG=A.weekGoal||WEEK_GOAL, left=Math.max(0,WG-w.sum), dLeft=7-((new Date(t+'T12:00:00').getDay()+6)%7);
      mid=dcdRing('week',w.sum/WG*100,'Cette semaine',w.sum,WG,left>0?'encore '+fmt(left/dLeft)+' par jour':'objectif de la semaine atteint');
      st=S?D.stats([[yr?'Meilleur mois':'Meilleur jour',S.bestV==null?'—':compact(S.bestV),'',S.bestV!=null&&S.bestV<1e5?Math.round(S.bestV):null,'int'],
        ['Jours ≥ '+fmt(dayGoal()),String(S.goalDays),'/ '+S.n,S.goalDays,'int'],['Total',compact(S.sum),'',S.sum<1e5?Math.round(S.sum):null,'int']]):'<div class="dcd-card dcd-empty" data-dcd-b="vide">'+(Object.keys(H()).some(function(d){ return stepsOf(d)!=null; })?'Aucune donnée sur cette période.':'L’historique apparaîtra dès le premier envoi du Raccourci.')+'</div>';
    }
    return hero+mid+st+dcdRest();
  }
  // Sous la période : les 10 derniers jours (pas tout le mois — Adrien, 16/12), l'activité Santé, la saisie et le lien
  function dcdRest(){
    var D=DACD, t=today(), rows=[], h='';
    for(var i=0;i<10;i++){ var d=addD(t,-i), v=stepsOf(d), tr=tier(v), nm=dfr(d,{weekday:'long',day:'numeric'});
      rows.push({n:i===0?'Aujourd’hui':i===1?'Hier':nm,sub:i===0?nm.toLowerCase()+' · en cours':i===1?nm.toLowerCase():'',v:v==null?'—':fmt(v),bad:tr==='red'||tr==='blood'}); }
    if(rows.some(function(r){ return r.v!=='—'; })) h+=D.list(rows,'10 derniers jours');
    var mets=Object.keys(MET).filter(function(k){return Object.keys(H()).some(function(d){return H()[d][k]!=null;});});
    if(mets.length) h+='<div class="dcd-card" data-dcd-b="act"><div class="dcd-ch"><h3>Activité</h3><small>app Santé</small></div><div class="dcd-mets">'+mets.map(function(k){
        var m=MET[k], tv=(H()[t]||{})[k], s7=0,n7=0; for(var j=0;j<7;j++){var x=(H()[addD(t,-j)]||{})[k];if(x!=null){s7+=x;n7++;}}
        var f=function(x){return x==null?'—':(m.dec?String(Math.round(x*10)/10).replace('.',','):fmt(x));};
        return '<div><span>'+m.lbl+'</span><b>'+f(tv)+(m.u?'<small>'+m.u+'</small>':'')+'</b><em>moy. 7 j : '+f(n7?s7/n7:null)+'</em></div>'; }).join('')+'</div></div>';
    var L=[{lead:'<span class="dcd-chip" style="--c:#A3AAB8">'+D.ico('pencil')+'</span>',n:'Saisir des pas à la main',sub:'si Santé n’a rien envoyé',on:'STEPS._dcdManual()',ic:'chev'}];
    if(link()) L.push({lead:'<span class="dcd-chip" style="--c:#A3AAB8">'+D.ico('link')+'</span>',n:'Lien du raccourci',sub:'à coller dans Raccourcis',on:'STEPS._copy()',v:'Copier'});
    if(_status==='notable'||_status==='err') h+='<p class="st-sync-error dcd-err" data-dcd-b="err">'+(_status==='notable'?'Connexion Santé incomplète : vérifie l’installation Supabase.':'La synchronisation Santé a échoué. Vérifie la connexion puis actualise.')+'</p>';
    return h+D.list(L);
  }
  function dcdPage(){
    return DACD.top('Pas',{close:'STEPS.close()',sub:meta().syncAt?'synchro '+ago(meta().syncAt):'objectif : '+goalTxt(),plus:'STEPS._dcdManual()',plusLbl:'Saisir des pas à la main'})
      +'<div class="as-scroll st-scroll dcd-scroll"><div class="st-history dcd-h">'+dcdHistory()+'</div></div>';
  }
  // Feuille « Pas à la main » (7 derniers jours, comme la saisie repliée de la version actuelle)
  var DM=null;
  function dcdManual(d,keep){
    var t=today(), old=$('stMv'); if(!d) d=ST.pick&&ST.mode!=='year'&&ST.pick>=addD(t,-6)?ST.pick:t;
    if(d>t||d<addD(t,-6)) return;
    DM=d; var e=H()[d]||{}, has=e.steps!=null||hourlySteps(d)!=null;
    DACD.sheet(ensureOv(),'stDcdSheet','Pas à la main',DACD.dayNav(d===t?'Aujourd’hui':d===addD(t,-1)?'Hier':dfr(d,{weekday:'long',day:'numeric',month:'long'}),d>addD(t,-6)?"STEPS._dcdManual('"+addD(d,-1)+"',1)":'',d<t?"STEPS._dcdManual('"+addD(d,1)+"',1)":'')
      +'<input type="hidden" id="stMd" value="'+d+'">'
      +DACD.field({id:'stMv',lbl:'Nombre de pas',unit:'pas',mode:'numeric',val:e.ms!=null?String(e.ms):keep&&old?old.value:'',ph:'0',big:1})
      +'<p class="dcd-sub dcd-sheet__p">'+(has?'Santé a déjà envoyé '+fmt(stepsOf(d))+' pas pour ce jour : sa valeur reste prioritaire.':'Seulement si le Raccourci n’a rien envoyé pour ce jour. Santé reste prioritaire.')+'</p>'
      +'<button type="button" class="dcd-cta" onclick="STEPS._dcdSave()">Enregistrer</button>','STEPS._dcdClose()');
  }
  function dcdSave(){
    var i=$('stMv'); if(!i) return; i.value=i.value.replace(/\s/g,'');
    var v=parseInt(i.value,10), ok=!(isNaN(v)||v<0||v>100000); manual(); if(ok) dcdClose();
  }
  function dcdClose(){ DM=null; DACD.unsheet('stDcdSheet'); }
  function cardWeek(w,selectedDate){
    var t=today(), J=['L','M','M','J','V','S','D'], mx=12000; w.days.forEach(function(x){ if(x.v>mx) mx=x.v; });
    if(A.app==='adrien') return '<div class="st-week big st-week-select">'+w.days.map(function(x,i){var hg=x.v!=null?Math.max(6,Math.round(x.v/mx*100)):0;
      return '<button type="button" class="st-bd'+(x.d===selectedDate?' selected':'')+(x.d===t?' now':'')+(x.fut?' fut':'')+'" onclick="STEPS._selectCard(\''+x.d+'\')" aria-label="'+new Date(x.d+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+' : '+(x.v==null?'aucune donnée':fmt(x.v)+' pas')+'" aria-pressed="'+(x.d===selectedDate)+'"><span class="st-bv">'+(x.v!=null?fmt(x.v):'')+'</span><span class="st-bc"><i class="t-'+tier(x.v)+'" style="height:'+hg+'%"></i></span><span class="st-bl">'+J[i]+'</span></button>';}).join('')+'</div>';
    return '<div class="st-week big">'+w.days.map(function(x,i){ var hg=x.v!=null?Math.max(6,Math.round(x.v/mx*100)):0;
      return '<div class="st-bd'+(x.d===t?' now':'')+(x.fut?' fut':'')+'"><span class="st-bv">'+(x.v!=null?k1(x.v):'')+'</span><span class="st-bc"><i class="t-'+tier(x.v)+'" style="height:'+hg+'%"></i><b class="st-g8" style="bottom:'+(8000/mx*100)+'%"></b></span><span class="st-bl">'+J[i]+'</span></div>'; }).join('')+'</div>';
  }
  function refresh(){
    // Le raccourci s'exécute dans une autre app : relire au retour, puis laisser le temps au POST.
    _refreshUntil=Date.now()+60000;
    A.toast('Raccourci lancé — reviens dans MASSUP après son exécution.');
    try{ window.location.href='shortcuts://run-shortcut?name='+encodeURIComponent(SC); }
    catch(e){ _refreshUntil=0; A.toast('Impossible d’ouvrir Raccourcis sur cet appareil.'); }
  }
  function manual(){
    var d=$('stMd').value, v=parseInt($('stMv').value,10);
    if(isNaN(v)||v<0||v>100000){ A.toast('Nombre de pas invalide'); return; }
    var e=H()[d]||(H()[d]={}); e.ms=v; A.save();
    A.toast(e.steps!=null?'Santé a déjà une valeur pour ce jour — elle reste prioritaire':'👟 '+fmt(v)+' pas enregistrés');
    render();
  }
  function copy(){ var L=link(); if(!L) return; try{ navigator.clipboard.writeText(L).then(function(){ A.toast('🔗 Lien copié — colle-le dans le Raccourci'); },function(){ window.prompt('Copie ton lien :',L); }); }catch(e){ window.prompt('Copie ton lien :',L); } }
  document.addEventListener('visibilitychange',function(){
    if(document.hidden||!A) return;
    if(Date.now()<_refreshUntil){
      pull(true);
      [1500,4000,9000].forEach(function(delay){
        setTimeout(function(){ if(!document.hidden&&Date.now()<_refreshUntil) pull(true); },delay);
      });
    } else pull(false);
  });
  function init(adapter){ A=adapter; if(A&&A.weekGoal) WEEK_GOAL=A.weekGoal; }
  // 29/11 (Adrien : « ça fait un shake et ça remet la page tout en haut, partout ») : au re-rendu d'un MÊME écran,
  // TOUTES les zones qui défilent gardent leur position (zone principale, menu burger, feuilles…), pas seulement la 1re.
  // Clé d'une zone = son id, sinon sa 1re classe + son rang parmi les zones de même classe.
  function scrollKeyOf(el){ if(el.id) return '#'+el.id; var c=typeof el.className==='string'?el.className.trim().split(/\s+/)[0]:''; return c?'.'+c:el.tagName; }
  function saveScrolls(root){
    var out=[], seen={};
    Array.prototype.forEach.call(root.querySelectorAll('*'),function(el){
      var k=scrollKeyOf(el), i=seen[k]=(seen[k]||0)+1;
      if(el.scrollTop>0||el.scrollLeft>0) out.push({k:k,i:i,t:el.scrollTop,l:el.scrollLeft});
    });
    return out;
  }
  function restoreScrolls(root,saved){
    if(!saved.length) return;
    var seen={}, want={}; saved.forEach(function(s){ want[s.k+'|'+s.i]=s; });
    Array.prototype.forEach.call(root.querySelectorAll('*'),function(el){
      var k=scrollKeyOf(el), i=seen[k]=(seen[k]||0)+1, s=want[k+'|'+i];
      if(s){ el.scrollTop=s.t; el.scrollLeft=s.l; }
    });
  }
  function renderPreservingScroll(body,html,preserve){
    if(!body.querySelectorAll){ // environnement minimal (tests) : zone principale seulement
      var o=body.querySelector('.as-scroll'), st=o?o.scrollTop:0; body.innerHTML=html;
      if(preserve&&o){ var n=body.querySelector('.as-scroll'); if(n) n.scrollTop=st; } return;
    }
    var saved=preserve?saveScrolls(body):[];
    body.innerHTML=html;
    restoreScrolls(body,saved);
  }
  // Rendu d'un écran plein (LiveUp, bilans…) : même écran (même clé) → on garde TOUS les défilements et on ne rejoue
  // PAS l'animation d'entrée (c'était le « shake » à chaque bouton) ; nouvel écran → animation d'entrée, en haut.
  // Renvoie true si l'écran a changé (pour ne rejouer les compteurs animés qu'à ce moment-là).
  function renderScreen(body,html,key,dir){
    var same=key!=null&&body.getAttribute('data-render-key')===String(key);
    renderPreservingScroll(body,html,same);
    if(key!=null) body.setAttribute('data-render-key',String(key));
    if(body.classList) body.classList.toggle('as-still',same); // .as-still : les animations d'entrée des éléments ne rejouent pas
    if(same) return false;
    body.classList.remove('as-anim-fwd','as-anim-back');
    void body.offsetWidth;
    body.classList.add(dir==='back'?'as-anim-back':'as-anim-fwd');
    return true;
  }
  return {init:init,renderCard:renderCard,open:open,close:close,refresh:refresh,pull:pull,week:week,weekPts:weekPts,bloodDays:bloodDays,stepsOf:stepsOf,tier:tier,
    renderPreservingScroll:renderPreservingScroll,renderScreen:renderScreen,saveScrolls:saveScrolls,restoreScrolls:restoreScrolls,_mode:setMode,_select:selectPoint,_selectCard:selectCardDate,_page:page,_pageBtn:pageBtn,swipe:swipe,slideGo:slideGo,_manual:manual,_copy:copy,_dcdManual:dcdManual,_dcdSave:dcdSave,_dcdClose:dcdClose};
})();

/* ═══ DA « Courant » · pages de détail du Bilan (16/12/2026) — gabarit commun Sommeil · Pas · Nutrition ═══
   Maquette : design_delivery/refonte_2026-12/v6.html (dTop · dHero · dStats · dList). Briques HTML seulement :
   chaque page (sleep.js, steps.js, intake.js) calcule ses chiffres comme avant et ne passe par ici QUE si <html>
   porte da-courant — sinon rien ne change. Styles : courant-details.css (préfixe html.da-courant, classes dcd-).
   enter(root) = l'arrivée animée (barres qui poussent, chiffres qui montent), une seule fois à l'ouverture. */
var DACD=(function(){
  'use strict';
  // (environnement de test minimal : pas de documentElement → jamais Courant)
  function on(){ try{ var de=document.documentElement; return !!(de&&de.classList&&de.classList.contains('da-courant')); }catch(e){ return false; } }
  var RM=false; try{ RM=matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var P={
    back:'<path d="m15 18-6-6 6-6"/>', x:'<path d="M18 6 6 18M6 6l12 12"/>', plus:'<path d="M12 5v14M5 12h14"/>',
    chev:'<path d="m9 6 6 6-6 6"/>', down:'<path d="m6 9 6 6 6-6"/>', cal:'<rect x="4" y="5.5" width="16" height="15" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', pencil:'<path d="M4 20h4L19 9l-4-4L4 16Z"/>',
    alert:'<path d="M12 3 2 20h20Z"/><path d="M12 10v4M12 17v.5"/>',
    pot:'<path d="M3 10h18"/><path d="M5 10v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7"/><path d="M8.5 6.5c0-1 1-1.5 1-3M12 6.5c0-1 1-1.5 1-3M15.5 6.5c0-1 1-1.5 1-3"/>',
    moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
    steps:'<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0Z"/>'
  };
  function ico(k,cls){ return '<svg class="dcd-i'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(P[k]||'')+'</svg>'; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  // En-tête : retour (ou ✕) · titre (+ sous-titre) · bouton + optionnel. o = {close, sub, plus, plusLbl, x}
  function top(t,o){ o=o||{};
    return '<div class="dcd-top"><button type="button" class="dcd-ib" onclick="'+o.close+'" aria-label="'+(o.x?'Fermer':'Retour')+'">'+ico(o.x?'x':'back')+'</button>'
      +'<div class="dcd-top__t"><b>'+t+'</b>'+(o.sub?'<small>'+o.sub+'</small>':'')+'</div>'
      +(o.plus?'<button type="button" class="dcd-ib" onclick="'+o.plus+'" aria-label="'+esc(o.plusLbl||'Ajouter')+'">'+ico('plus')+'</button>':'<span class="dcd-ib dcd-ib--void" aria-hidden="true"></span>')+'</div>';
  }
  // Petit segment (7 nuits | 30 nuits, Semaine | Mois | An) : L = [[valeur, libellé, actif, onclick]]
  function seg(L,cls){ return '<div class="dcd-seg'+(cls?' '+cls:'')+'" role="tablist">'+L.map(function(x){ return '<button type="button" role="tab" aria-selected="'+(!!x[2])+'" class="'+(x[2]?'on':'')+'" onclick="'+x[3]+'">'+(x[2]?'<i class="dcd-seg__th" aria-hidden="true"></i>':'')+'<span>'+x[1]+'</span></button>'; }).join('')+'</div>'; }
  // Un chiffre qui sait défiler : n = valeur, f = format (hm minutes, int, d1, sg signé, clk heure depuis 18 h), k = clé (le même
  // chiffre avant/après un changement de période ou de jour roule de l'ancienne valeur à la nouvelle)
  function num(txt,n,f,k){ return '<span'+(n!=null&&isFinite(n)?' data-dcd-n="'+n+'" data-dcd-f="'+(f||'int')+'"':'')+' data-dcd-k="'+k+'">'+txt+'</span>'; }
  // Axes OPTIQUES (16/12, Adrien : « les lettres sont pas bien centrées », « le chiffre est encore plus à gauche ») : le blanc que
  // chaque glyphe d'Inter Tight garde à sa gauche et à sa droite, en millièmes de sa taille (mesuré sur la police, graisses 500 et 600).
  var INK={5:'L59,24 M59,59 J14,59 V4,4 S30,30 D59,35 F59,34 A4,4 O35,35 N59,59 T23,23 G35,38 P59,27 l51,51 m51,51 j-38,37 v7,7 s26,24 d26,51 a24,51 n51,51 r51,0 e26,24 u51,51 035,35 125,59 248,44 346,43 434,32 551,35 635,35 723,23 835,35 935,35 —0,0',
    6:'035,35 127,53 242,40 341,39 433,29 548,35 635,35 722,21 835,35 935,35 —0,0'};
  Object.keys(INK).forEach(function(w){ var o={}; INK[w].split(' ').forEach(function(x){ o[x.charAt(0)]=x.slice(1).split(',').map(Number); }); INK[w]=o; });
  // Bord gauche : l'encre du premier caractère tombe toujours à 0,7 px du bord (le blanc naturel d'un M en 13 px), quelle que soit la taille
  function edge(t,w,pad){ var g=INK[w||6][String(t).charAt(0)]; return 'margin-left:calc(.7px - '+((g?g[0]:35)/1000+(pad||0)).toFixed(3)+'em)'; }
  // Centre : décale l'étiquette pour que son ENCRE (et non sa boîte) soit au milieu de sa colonne
  function mid(t){ t=String(t); var a=INK[5][t.charAt(0)], b=INK[5][t.charAt(t.length-1)], d=a&&b?(b[1]-a[0])/2000:0; return d?' style="transform:translateX('+d.toFixed(4)+'em)"':''; }
  // Chiffre héros en dégradé du thème
  function big(txt,n,f,unit){ return '<div class="dcd-v40'+(n==null?' is-nil':'')+'" style="'+edge(txt,6,.02)+'">'+num(txt,n,f,'hero').replace('<span','<span class="dcd-g"')+(unit?'<small>'+unit+'</small>':'')+'</div>'; }
  // Carte héros : deux lueurs du thème (haut gauche, bas droite) qui dérivent. --t = l'heure de la page : la dérive ne repart
  // pas de zéro quand la carte est redessinée.
  function hero(html,style){ return '<div class="dcd-card dcd-hero" data-dcd-b="hero"'+(style?' style="'+style+'"':'')+'><span class="dcd-aura" style="--t:-'+(performance.now()/1000).toFixed(2)+'s" aria-hidden="true"><i></i><i></i></span>'+html+'</div>'; }
  // Barres : B = [{h:%, bad, sel, now, na, s, e (dates), on:onclick, lbl:aria}], o = {goal:%, goalLab}. Bouton si on, sinon span.
  function dn(s){ var p=String(s).split('-'); return Math.round(Date.UTC(+p[0],p[1]-1,+p[2])/864e5); }
  function bars(B,o){ o=o||{};
    var n=B.length, hs=B.some(function(b){ return b.sel; }), hn=B.some(function(b){ return b.now; });
    return '<div class="dcd-bars'+(n>14?' is-dense':'')+(hs?' has-sel':hn?' has-now':'')+'" style="grid-template-columns:repeat('+n+',minmax(0,1fr))">'
      +B.map(function(b,i){ var tag=b.on?'button':'span', cl='dcd-b'+(b.sel?' sel':'')+(b.now?' now':'')+(b.bad?' bad':'')+(b.na?' na':'');
        return '<'+tag+(b.on?' type="button" onclick="'+b.on+'" aria-pressed="'+(!!b.sel)+'"':'')+' class="'+cl+'" style="--i:'+i+'"'+(b.s?' data-s="'+dn(b.s)+'" data-e="'+dn(b.e||b.s)+'"':'')+(b.lbl?' aria-label="'+esc(b.lbl)+'"':'')+'><i style="height:'+Math.max(0,Math.min(100,b.h||0)).toFixed(1)+'%"></i></'+tag+'>'; }).join('')
      +(o.goal!=null?'<span class="dcd-goal" style="bottom:'+Math.min(100,o.goal).toFixed(1)+'%" aria-hidden="true"><em>'+(o.goalLab||'')+'</em></span>':'')
      +'</div>';
  }
  // Libellés : en vue mois, le jour choisi s'affiche et ses voisins trop proches s'effacent
  function axis(L,o){ o=o||{}; var si=o.sel==null?-1:o.sel;
    return '<div class="dcd-axis" style="grid-template-columns:repeat('+L.length+',minmax(0,1fr))" aria-hidden="true">'+L.map(function(l,i){ var x=l; if(o.selLab&&si>=0){ if(i===si) x=o.selLab; else if(Math.abs(i-si)<3) x=''; }
      return '<span'+(i===si?' class="on"':'')+mid(x)+'>'+x+'</span>'; }).join('')+'</div>'; }
  function slide(B,L,o){ return bars(B,o)+axis(L,o); }
  function chart(html,cls){ return '<div class="dcd-chart'+(cls?' '+cls:'')+'"><div class="dcd-track"><div class="dcd-slide">'+html+'</div></div></div>'; }
  function nav(label,prev,next,canNext){ return '<div class="dcd-nav"><button type="button" class="dcd-ib dcd-ib--sm" onclick="'+prev+'" aria-label="Période précédente">'+ico('back')+'</button><span data-dcd-t="nav">'+label+'</span><button type="button" class="dcd-ib dcd-ib--sm" onclick="'+next+'" aria-label="Période suivante"'+(canNext?'':' disabled')+'>'+ico('chev')+'</button></div>'; }
  // Cartes de stats en verre : L = [[libellé, valeur, unité/complément, n, format, classe]]
  function stats(L){ return '<div class="dcd-stats" data-dcd-b="stats" style="grid-template-columns:repeat('+L.length+',minmax(0,1fr))">'+L.map(function(x,i){ return '<div class="dcd-stat"><span data-dcd-t="s'+i+'">'+x[0]+'</span><b'+(x[5]?' class="'+x[5]+'"':'')+'>'+num(x[1],x[3],x[4],'s'+i)+(x[2]?'<small>'+x[2]+'</small>':'')+'</b></div>'; }).join('')+'</div>'; }
  // Liste : L = [{n, sub, v, bad, on, ic, lead}] (ic = pencil | chev | rien)
  function list(L,title,key){ return '<div class="dcd-card dcd-list'+(title?' has-t':'')+'" data-dcd-b="'+(key||title||'liste')+'">'+(title?'<div class="dcd-ch"><h3>'+title+'</h3></div>':'')+'<div class="dcd-rows">'+L.map(function(r){
      var tag=r.on?'button':'div';
      return '<'+tag+(r.on?' type="button" onclick="'+r.on+'"':'')+' class="dcd-row'+(r.sel?' sel':'')+'">'+(r.lead||'')+'<span class="dcd-row__n">'+r.n+(r.sub?'<small>'+r.sub+'</small>':'')+'</span>'
        +(r.v!=null?'<b class="dcd-row__v'+(r.bad?' bad':'')+'">'+r.v+'</b>':'')+(r.ic?ico(r.ic,'dcd-chev'):'')+'</'+tag+'>'; }).join('')+'</div></div>'; }

  /* ── Feuilles du bas et champs (saisie d'une nuit, des pas, d'une journée) ── */
  function sheet(host,id,title,html,close){
    var L=document.getElementById(id), fresh=!L||L.classList.contains('is-out');
    if(L&&fresh) L.remove();
    if(fresh){ L=document.createElement('div'); L.id=id; L.className='dcd-layer is-in'; host.appendChild(L); } else L.classList.remove('is-in');
    L.innerHTML='<div class="dcd-scrim" onclick="'+close+'"></div><div class="dcd-sheet" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><div class="dcd-grab" aria-hidden="true"></div>'
      +'<div class="dcd-sheet__h"><h2>'+title+'</h2><button type="button" class="dcd-ib" onclick="'+close+'" aria-label="Fermer">'+ico('x')+'</button></div>'+html+'</div>';
    return L;
  }
  function unsheet(id){ var L=document.getElementById(id); if(!L) return; if(RM){ L.remove(); return; } L.classList.remove('is-in'); L.classList.add('is-out'); setTimeout(function(){ if(L.classList.contains('is-out')) L.remove(); },240); }
  // ‹ Lundi 14 décembre › ; o.date = {val, max, on} : le libellé ouvre aussi le calendrier du téléphone
  function dayNav(lbl,prev,next,o){ var b=function(on,ic,a){ return '<button type="button" class="dcd-ib dcd-ib--sm" onclick="'+on+'" aria-label="'+a+'"'+(on?'':' disabled')+'>'+ico(ic)+'</button>'; };
    return '<div class="dcd-dnav">'+b(prev,'back','Précédent')+'<label><span>'+lbl+'</span>'+(o?ico('cal')+'<input type="date" aria-label="Date" value="'+o.val+'" max="'+o.max+'" onclick="DACD.pick(this)" onchange="'+o.on+'">':'')+'</label>'+b(next,'chev','Suivant')+'</div>'; }
  // Heure : c'est NOTRE texte (grand, centré) qu'on voit ; le vrai champ du téléphone est posé dessus, transparent
  // (Safari iPhone affiche sinon l'heure en petit et plus haut que le centre — signalé par Adrien le 16/12)
  function time(o){ return '<label class="dcd-time"><span>'+o.lbl+'</span><b class="'+(o.val?'':'is-empty')+'">'+(o.val||'--:--')+'</b><input id="'+o.id+'" type="time" value="'+(o.val||'')+'" aria-label="'+o.lbl+'" onclick="DACD.pick(this)" oninput="DACD.tick(this);'+(o.on||'')+'"></label>'; }
  function tick(i){ var b=i.parentNode.querySelector('b'); b.textContent=i.value||'--:--'; b.classList.toggle('is-empty',!i.value); }
  function pick(i){ try{ if(i.showPicker&&!('ontouchstart' in window)) i.showPicker(); }catch(e){} }
  // Nombre : o = {id, lbl, unit, val, ph, mode, on, c (couleur du libellé), big}
  function field(o){ return '<label class="dcd-field'+(o.big?' is-big':'')+'"'+(o.c?' style="--c:'+o.c+'"':'')+'><span>'+o.lbl+'</span><span class="dcd-field__r"><input'+(o.id?' id="'+o.id+'"':'')+' type="text" inputmode="'+(o.mode||'decimal')+'" autocomplete="off" value="'+esc(o.val)+'" placeholder="'+(o.ph||'—')+'"'+(o.on?' oninput="'+o.on+'"':'')+'><small>'+o.unit+'</small></span></label>'; }

  /* ── Mouvement (16/12, Adrien : « j'aime bien Santé d'Apple, que tout soit fluide et que ça matche ») ──
     swap(el, html) : remplace le contenu et anime la DIFFÉRENCE — chaque barre part de là où était son jour (semaine → mois :
     les 7 jours se resserrent à leur place ; an → mois : les jours sortent de la barre du mois), les chiffres roulent, la
     pastille du segment glisse, les cartes se décalent. turn/pager : la période voisine est déjà dessinée à côté et suit le
     doigt. Seulement transform/opacity (aucun recalcul de mise en page), rien si « réduire les animations ». */
  var EASE='cubic-bezier(.22,.8,.24,1)', paging=0;
  function all(r,q){ return Array.prototype.slice.call(r.querySelectorAll(q)); }
  function barList(el){ var c=el.querySelector('.dcd-slide'); if(!c) return []; return all(c,'.dcd-b').map(function(b){ var i=b.firstChild, r=i.getBoundingClientRect(); return {s:+b.dataset.s,e:+b.dataset.e,l:r.left,w:r.width,h:r.height,o:+getComputedStyle(i).opacity,el:i}; }); }
  function snap(el){
    var A={bars:barList(el),n:{},t:{},b:{},seg:[],goal:null,ring:null,ax:'',slide:''}, x;
    all(el,'[data-dcd-k]').forEach(function(e){ A.n[e.dataset.dcdK]={v:e._cur!=null?e._cur:e.dataset.dcdN==null?null:+e.dataset.dcdN,f:e.dataset.dcdF}; });
    all(el,'[data-dcd-t]').forEach(function(e){ A.t[e.dataset.dcdT]=e.textContent; });
    all(el,'[data-dcd-b]').forEach(function(e){ var r=e.getBoundingClientRect(); A.b[e.dataset.dcdB]={y:r.top,h:r.height}; });
    all(el,'.dcd-seg__th').forEach(function(e){ A.seg.push(e.getBoundingClientRect()); });
    if((x=el.querySelector('.dcd-slide'))) A.slide=x.innerHTML;
    if((x=el.querySelector('.dcd-slide .dcd-goal'))) A.goal=x.getBoundingClientRect().top;
    if((x=el.querySelector('.dcd-slide .dcd-axis'))) A.ax=x.innerHTML;
    if((x=el.querySelector('.dcd-ring .fg'))) A.ring=getComputedStyle(x).strokeDashoffset;
    return A;
  }
  // D'où vient une barre : même jour → même barre ; jour dans un mois → sa tranche ; mois fait de jours → l'ensemble de ses jours
  function from(O,n){
    var H=O.filter(function(o){ return o.s<=n.e&&o.e>=n.s&&o.w; }); if(!H.length) return null;
    if(H.length===1){ var o=H[0], sp=o.e-o.s+1, k=n.e-n.s+1; return sp>k?{l:o.l+o.w*(n.s-o.s)/sp,w:o.w*k/sp,h:o.h,o:o.o}:o; }
    var l=Math.min.apply(null,H.map(function(o){ return o.l; })), r=Math.max.apply(null,H.map(function(o){ return o.l+o.w; }));
    return {l:l,w:r-l,h:H.reduce(function(a,o){ return a+o.h; },0)/H.length,o:H[0].o};
  }
  function roll(e,a,b,f){
    var end=e.textContent, t0=performance.now(), T=560;
    (function step(now){ if(!e.isConnected) return; var k=Math.min(1,Math.max(0,(now-t0)/T)), q=1-Math.pow(1-k,3);
      if(k<1){ e._cur=a+(b-a)*q; e.textContent=fmtN(e._cur,f); requestAnimationFrame(step); } else { e._cur=null; e.textContent=end; } })(t0);
  }
  function play(el,A){
    var pg=paging, N=barList(el), T=440;
    if(!pg&&N.length&&A.bars.length){
      var same=N.length===A.bars.length&&N[0].s===A.bars[0].s&&N[0].e===A.bars[0].e;
      N.forEach(function(n,i){ if(!n.h) return; var o=from(A.bars,n), op=n.o;
        n.el.style.transformOrigin='0 100%';
        if(o){ var mv=Math.abs(o.l-n.l)>.5||Math.abs(o.w-n.w)>.5||Math.abs(o.h-n.h)>.5; if(!mv&&Math.abs(o.o-op)<.02) return;
          n.el.animate([{transform:mv?'translateX('+(o.l-n.l).toFixed(1)+'px) scale('+(o.w/n.w).toFixed(3)+','+(o.h/n.h).toFixed(3)+')':'none',opacity:o.o},{transform:'none',opacity:op}],{duration:mv?T:220,easing:EASE}); }
        else n.el.animate([{transform:'scaleY(0)',opacity:0},{transform:'none',opacity:op}],{duration:T,delay:60+Math.min(i,30)*7,easing:EASE,fill:'backwards'}); });
      if(!same){ // les jours qui disparaissent s'effacent au lieu de sauter
        var tr=el.querySelector('.dcd-track'), g=document.createElement('div'); g.className='dcd-slide is-side'; g.setAttribute('aria-hidden','true'); g.style.left='0'; g.innerHTML=A.slide;
        all(g,'.dcd-b').forEach(function(b){ if(N.some(function(n){ return n.s<=+b.dataset.e&&n.e>=+b.dataset.s; })) b.firstChild.style.visibility='hidden'; });
        all(g,'.dcd-goal,.dcd-axis').forEach(function(b){ b.remove(); });
        tr.appendChild(g); g.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-out',fill:'forwards'}).onfinish=function(){ g.remove(); };
      }
      var gl=el.querySelector('.dcd-slide .dcd-goal'); if(gl&&A.goal!=null){ var dg=A.goal-gl.getBoundingClientRect().top; if(Math.abs(dg)>.5) gl.animate([{transform:'translateY('+dg.toFixed(1)+'px)'},{transform:'none'}],{duration:T,easing:EASE}); }
      var ax=el.querySelector('.dcd-slide .dcd-axis'); if(ax&&ax.innerHTML!==A.ax) ax.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'});
    }
    all(el,'.dcd-seg').forEach(function(s,i){ var th=s.querySelector('.dcd-seg__th'), o=A.seg[i]; if(!th||!o||!o.width) return; s.classList.add('mv'); var r=th.getBoundingClientRect();
      if(Math.abs(r.left-o.left)<1){ s.classList.remove('mv'); return; }
      th.style.transformOrigin='0 50%'; th.animate([{transform:'translateX('+(o.left-r.left).toFixed(1)+'px) scaleX('+(o.width/r.width).toFixed(3)+')'},{transform:'none'}],{duration:320,easing:EASE}).onfinish=function(){ s.classList.remove('mv'); }; });
    all(el,'[data-dcd-k]').forEach(function(e){ var o=A.n[e.dataset.dcdK], v=e.dataset.dcdN==null?null:+e.dataset.dcdN, f=e.dataset.dcdF;
      if(o&&o.v!=null&&v!=null&&o.f===f){ if(o.v!==v) roll(e,o.v,v,f); } else if(o&&(o.v!=null||v!=null)) e.animate([{opacity:0},{opacity:1}],{duration:300,easing:'ease-out'}); });
    all(el,'[data-dcd-t]').forEach(function(e){ var o=A.t[e.dataset.dcdT]; if(o===e.textContent) return; e.animate([{opacity:0,transform:'translateX('+(pg*14)+'px)'},{opacity:1,transform:'none'}],{duration:320,easing:EASE}); });
    var k=0;
    all(el,'[data-dcd-b]').forEach(function(e){ var o=A.b[e.dataset.dcdB], r;
      if(!o){ e.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:380,delay:40*k++,easing:EASE,fill:'backwards'});
        all(e,'.dcd-trk>i').forEach(function(t){ t.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:800,delay:80,easing:EASE,fill:'backwards'}); }); return; }
      r=e.getBoundingClientRect(); var dy=o.y-r.top, dh=r.height-o.h;
      if(Math.abs(dy)>1&&Math.abs(dy)<900) e.animate([{transform:'translateY('+dy.toFixed(1)+'px)'},{transform:'none'}],{duration:380,easing:EASE});
      if(dh>1&&e.dataset.dcdB==='hero') e.animate([{clipPath:'inset(0 0 '+dh.toFixed(1)+'px 0 round 22px)'},{clipPath:'inset(0 0 0 0 round 22px)'}],{duration:380,easing:EASE}); });
    var rg=el.querySelector('.dcd-ring .fg'); if(rg&&A.ring!=null) rg.animate([{strokeDashoffset:A.ring},{strokeDashoffset:getComputedStyle(rg).strokeDashoffset}],{duration:700,easing:EASE});
  }
  function swap(el,html){
    if(!el) return;
    if(RM||!on()||!el.animate){ el.innerHTML=html; return; }
    var r=el.closest('.dcd-in'); if(r) r.classList.remove('dcd-in'); // l'arrivée ne rejoue pas sur un toucher
    var A=snap(el); el.innerHTML=html; play(el,A);
  }
  // Période suivante/précédente. api = {wrap() → .dcd-chart, peek(dir) → graphique voisin ou null, go(dir) → change et re-rend}.
  // dx = où en est le doigt. L'ancien graphique part pendant que le nouveau arrive, sans trou entre les deux.
  function turn(api,dir,dx){
    var w=api.wrap(), o=w&&w.querySelector('.dcd-slide'), h=o&&o.innerHTML, ok, t, g, W;
    paging=dir; try{ ok=api.go(dir); } finally { paging=0; }
    w=api.wrap(); t=w&&w.querySelector('.dcd-track');
    if(!ok||!t||h==null||RM||!t.animate) return ok;
    W=w.clientWidth; g=side(h,dir>0?-W:W); t.appendChild(g); dx=dx||0;
    t.animate([{transform:'translate3d('+(dir*W+dx)+'px,0,0)'},{transform:'translate3d(0,0,0)'}],{duration:dx?360:440,easing:EASE}).onfinish=function(){ g.remove(); };
    return ok;
  }
  function side(h,left){ var g=document.createElement('div'); g.className='dcd-slide is-side'; g.setAttribute('aria-hidden','true'); g.style.left=left+'px'; g.innerHTML=h; return g; }
  function pager(api){
    var w=api.wrap(); if(!w||w._pg||!w.addEventListener) return; w._pg=1;
    var x0=null,y0=0,t0=0,dx=0,drag=null,P=null,N=null,t=w.querySelector('.dcd-track');
    w.addEventListener('pointerdown',function(e){ if(e.button) return; x0=e.clientX; y0=e.clientY; t0=performance.now(); dx=0; drag=null; });
    w.addEventListener('pointermove',function(e){
      if(x0==null) return; dx=e.clientX-x0; var dy=e.clientY-y0, W;
      if(drag===null){
        if(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.2){ drag=true; try{ w.setPointerCapture(e.pointerId); }catch(er){}
          P=api.peek(-1); N=api.peek(1); if(RM) return;
          if(t.getAnimations) t.getAnimations().forEach(function(a){ a.finish(); }); all(t,'.is-side').forEach(function(g){ g.remove(); });
          W=w.clientWidth; if(P!=null) t.appendChild(side(P,-W)); if(N!=null) t.appendChild(side(N,W)); x0=e.clientX; t0=performance.now(); dx=0; }
        else { if(Math.abs(dy)>8) x0=null; return; } }
      if(RM) return;
      t.style.transform='translate3d('+(dx*((dx<0?N:P)==null?.22:1)).toFixed(1)+'px,0,0)';
    });
    function end(cancel){
      if(x0==null) return; x0=null; if(!drag) return; drag=null;
      var dir=dx<0?1:-1, can=(dir>0?N:P)!=null, v=Math.abs(dx)/Math.max(1,performance.now()-t0);
      w._sw=Date.now(); // le « click » qui suit un balayage ne choisit pas de barre
      if(!cancel&&can&&(Math.abs(dx)>70||(Math.abs(dx)>18&&v>.35))){ turn(api,dir,dx); return; }
      if(RM) return; var a=t.style.transform; t.style.transform='';
      if(t.animate&&a) t.animate([{transform:a},{transform:'translate3d(0,0,0)'}],{duration:300,easing:EASE}).onfinish=function(){ all(t,'.is-side').forEach(function(g){ g.remove(); }); };
    }
    w.addEventListener('pointerup',function(){ end(false); });
    w.addEventListener('pointercancel',function(){ end(true); });
    w.addEventListener('click',function(e){ if(w._sw&&Date.now()-w._sw<400){ e.stopPropagation(); e.preventDefault(); } },true);
  }

  // Arrivée : classe dcd-in sur la page (les barres poussent, la courbe se remplit, les cartes montent) + compteurs
  function fmtN(v,f){ var m;
    if(f==='hm'){ m=Math.round(v); return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0'); }
    if(f==='clk'){ m=((Math.round(v)+1080)%1440+1440)%1440; return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'); }
    if(f==='sg') return (v>=0?'+':'−')+Math.abs(Math.round(v)).toLocaleString('fr-FR');
    return Number(v).toLocaleString('fr-FR',{minimumFractionDigits:f==='d1'?1:0,maximumFractionDigits:f==='d1'?1:0}); }
  function enter(root){
    if(!on()||!root||RM) return;
    root.classList.remove('dcd-in'); void root.offsetWidth; root.classList.add('dcd-in');
    clearTimeout(root._dcdT); root._dcdT=setTimeout(function(){ root.classList.remove('dcd-in'); },2600);
    // compteurs relus à chaque image : un re-rendu juste après l'ouverture (synchro) garde l'animation
    var t0=performance.now();
    (function step(now){ var k=Math.min(1,(now-t0)/850), e=1-Math.pow(1-k,3);
      if(!root.classList.contains('dcd-in')) k=1; // un toucher a pris la main (swap)
      all(root,'[data-dcd-n]').forEach(function(el){
        if(el._cur!=null) return; // déjà en train de rouler (swap)
        if(el._dcdTxt==null) el._dcdTxt=el.textContent;
        var n=parseFloat(el.getAttribute('data-dcd-n')), f=el.getAttribute('data-dcd-f');
        el.textContent=k<1?fmtN(f==='clk'?n-45*(1-e):n*(0.82+0.18*e),f):el._dcdTxt;
      });
      if(k<1) requestAnimationFrame(step); })(t0);
  }
  return {on:on,edge:edge,mid:mid,fmt:fmtN,ico:ico,esc:esc,top:top,seg:seg,num:num,big:big,hero:hero,bars:bars,axis:axis,slide:slide,chart:chart,nav:nav,stats:stats,list:list,enter:enter,
    sheet:sheet,unsheet:unsheet,dayNav:dayNav,time:time,tick:tick,pick:pick,field:field,swap:swap,turn:turn,pager:pager};
})();
